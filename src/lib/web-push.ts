/**
 * Pure Web Crypto API + fetch Web Push sender (RFC 8292 VAPID + RFC 8291 aes128gcm).
 * 100% compatible with Cloudflare Workers / Edge Runtime (zero Node native modules).
 */

export interface PushSubscriptionRecord {
  endpoint: string;
  p256dh: string;
  auth: string;
}

export interface PushNotificationPayload {
  title: string;
  body: string;
  url?: string;
}

function base64UrlToUint8Array(base64Url: string): Uint8Array {
  const padding = "=".repeat((4 - (base64Url.length % 4)) % 4);
  const base64 = (base64Url + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    output[i] = raw.charCodeAt(i);
  }
  return output;
}

function uint8ArrayToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return buffer;
}

function concatUint8Arrays(...arrays: Uint8Array[]): Uint8Array {
  const totalLength = arrays.reduce((sum, arr) => sum + arr.byteLength, 0);
  const result = new Uint8Array(totalLength);
  let offset = 0;
  for (const arr of arrays) {
    result.set(arr, offset);
    offset += arr.byteLength;
  }
  return result;
}

async function hkdfExtractAndExpand({
  salt,
  ikm,
  info,
  length,
}: {
  salt: Uint8Array;
  ikm: Uint8Array;
  info: Uint8Array;
  length: number;
}): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    "raw",
    toArrayBuffer(ikm),
    { name: "HKDF" },
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: toArrayBuffer(salt),
      info: toArrayBuffer(info),
    },
    key,
    length * 8
  );
  return new Uint8Array(bits);
}

/**
 * Encrypts a UTF-8 JSON payload per RFC 8291 (aes128gcm content encoding).
 */
async function encryptPayload(
  payloadText: string,
  p256dhBase64Url: string,
  authBase64Url: string
): Promise<Uint8Array> {
  const encoder = new TextEncoder();
  const userPublicKeyBytes = base64UrlToUint8Array(p256dhBase64Url);
  const authSecretBytes = base64UrlToUint8Array(authBase64Url);

  // Import subscriber's P-256 public key for ECDH
  const userPublicKey = await crypto.subtle.importKey(
    "raw",
    toArrayBuffer(userPublicKeyBytes),
    { name: "ECDH", namedCurve: "P-256" },
    false,
    []
  );

  // Generate ephemeral P-256 keypair for this message
  const localKeyPair = await crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveBits"]
  );

  const localPublicKeyBytes = new Uint8Array(
    await crypto.subtle.exportKey("raw", localKeyPair.publicKey)
  );

  // Shared ECDH secret
  const sharedSecret = new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: "ECDH", public: userPublicKey },
      localKeyPair.privateKey,
      256
    )
  );

  // RFC 8291 Section 3.3: IKM = HKDF(salt=auth_secret, ikm=ecdh_secret, info="WebPush: info\0" || ua_public || as_public, L=32)
  const keyInfo = concatUint8Arrays(
    encoder.encode("WebPush: info\0"),
    userPublicKeyBytes,
    localPublicKeyBytes
  );
  const ikm = await hkdfExtractAndExpand({
    salt: authSecretBytes,
    ikm: sharedSecret,
    info: keyInfo,
    length: 32,
  });

  // Random 16-byte salt for content encryption
  const salt = crypto.getRandomValues(new Uint8Array(16));

  // Content Encryption Key (16 bytes) and Nonce (12 bytes)
  const cek = await hkdfExtractAndExpand({
    salt,
    ikm,
    info: encoder.encode("Content-Encoding: aes128gcm\0"),
    length: 16,
  });
  const nonce = await hkdfExtractAndExpand({
    salt,
    ikm,
    info: encoder.encode("Content-Encoding: nonce\0"),
    length: 12,
  });

  // Plaintext + RFC 8188 final record delimiter (0x02)
  const plaintext = concatUint8Arrays(
    encoder.encode(payloadText),
    new Uint8Array([2])
  );

  const aesKey = await crypto.subtle.importKey(
    "raw",
    toArrayBuffer(cek),
    { name: "AES-GCM" },
    false,
    ["encrypt"]
  );

  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: "AES-GCM", iv: toArrayBuffer(nonce), tagLength: 128 },
      aesKey,
      toArrayBuffer(plaintext)
    )
  );

  // RFC 8188 header: salt (16) || rs (4, uint32 BE = 4096) || idlen (1 = 65) || keyid (65)
  const recordSize = new Uint8Array(4);
  new DataView(recordSize.buffer).setUint32(0, 4096, false);
  const idLen = new Uint8Array([localPublicKeyBytes.byteLength]);

  return concatUint8Arrays(
    salt,
    recordSize,
    idLen,
    localPublicKeyBytes,
    ciphertext
  );
}

/**
 * Signs a VAPID ES256 JWT (RFC 8292) using Web Crypto API.
 */
async function createVapidJwt({
  audience,
  subject,
  publicKeyBase64Url,
  privateKeyBase64Url,
}: {
  audience: string;
  subject: string;
  publicKeyBase64Url: string;
  privateKeyBase64Url: string;
}): Promise<string> {
  const encoder = new TextEncoder();
  const pubBytes = base64UrlToUint8Array(publicKeyBase64Url);
  // Uncompressed P-256 public key: 0x04 || x (32) || y (32)
  const x = uint8ArrayToBase64Url(pubBytes.slice(1, 33));
  const y = uint8ArrayToBase64Url(pubBytes.slice(33, 65));

  const privateKey = await crypto.subtle.importKey(
    "jwk",
    {
      kty: "EC",
      crv: "P-256",
      x,
      y,
      d: privateKeyBase64Url,
      ext: false,
    },
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"]
  );

  const header = uint8ArrayToBase64Url(
    encoder.encode(JSON.stringify({ typ: "JWT", alg: "ES256" }))
  );
  const exp = Math.floor(Date.now() / 1000) + 12 * 60 * 60; // 12 hours
  const claims = uint8ArrayToBase64Url(
    encoder.encode(
      JSON.stringify({
        aud: audience,
        exp,
        sub: subject,
      })
    )
  );

  const unsignedToken = `${header}.${claims}`;
  const signature = new Uint8Array(
    await crypto.subtle.sign(
      { name: "ECDSA", hash: "SHA-256" },
      privateKey,
      encoder.encode(unsignedToken)
    )
  );

  return `${unsignedToken}.${uint8ArrayToBase64Url(signature)}`;
}

export async function sendWebPush({
  subscription,
  payload,
  vapidPublicKey,
  vapidPrivateKey,
  vapidSubject,
}: {
  subscription: PushSubscriptionRecord;
  payload: PushNotificationPayload;
  vapidPublicKey: string;
  vapidPrivateKey: string;
  vapidSubject: string;
}): Promise<{ ok: boolean; status: number }> {
  const endpointUrl = new URL(subscription.endpoint);
  const audience = `${endpointUrl.protocol}//${endpointUrl.host}`;

  const [jwt, encryptedBody] = await Promise.all([
    createVapidJwt({
      audience,
      subject: vapidSubject,
      publicKeyBase64Url: vapidPublicKey,
      privateKeyBase64Url: vapidPrivateKey,
    }),
    encryptPayload(
      JSON.stringify(payload),
      subscription.p256dh,
      subscription.auth
    ),
  ]);

  const response = await fetch(subscription.endpoint, {
    method: "POST",
    headers: {
      Authorization: `vapid t=${jwt}, k=${vapidPublicKey}`,
      "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream",
      TTL: "86400",
      Urgency: "high",
    },
    body: toArrayBuffer(encryptedBody),
  });

  return { ok: response.ok, status: response.status };
}
