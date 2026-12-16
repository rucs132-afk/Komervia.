import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const WEBHOOK_TOLERANCE_SECONDS = 300; // 5 minutes

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Verifies Polar.sh Standard Webhooks HMAC-SHA256 signature using Web Crypto API
 * (compatible with both Node.js and Cloudflare Workers).
 */
async function verifyPolarWebhookSignature({
  rawBody,
  webhookId,
  webhookTimestamp,
  webhookSignature,
  secret,
}: {
  rawBody: string;
  webhookId: string;
  webhookTimestamp: string;
  webhookSignature: string;
  secret: string;
}): Promise<boolean> {
  const timestampSec = Number.parseInt(webhookTimestamp, 10);
  if (!Number.isFinite(timestampSec)) return false;

  const nowSec = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSec - timestampSec) > WEBHOOK_TOLERANCE_SECONDS) {
    return false;
  }

  const encoder = new TextEncoder();
  const signedPayload = encoder.encode(
    `${webhookId}.${webhookTimestamp}.${rawBody}`
  );

  // Polar secrets can be `whsec_<base64>` (Standard Webhooks) or raw UTF-8 (`polar_whs_...`).
  const candidateKeys: Uint8Array[] = [];
  if (secret.startsWith("whsec_")) {
    try {
      candidateKeys.push(base64ToUint8Array(secret.slice("whsec_".length)));
    } catch {
      // Fallback to UTF-8 below
    }
  }
  candidateKeys.push(encoder.encode(secret));

  const signatures = webhookSignature
    .split(" ")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const [version, sig] = entry.split(",", 2);
      return { version, sig };
    })
    .filter((item) => item.version === "v1" && Boolean(item.sig));

  if (signatures.length === 0) return false;

  for (const keyBytes of candidateKeys) {
    const keyBuffer = new ArrayBuffer(keyBytes.byteLength);
    new Uint8Array(keyBuffer).set(keyBytes);

    const cryptoKey = await crypto.subtle.importKey(
      "raw",
      keyBuffer,
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    const mac = await crypto.subtle.sign("HMAC", cryptoKey, signedPayload);
    const expectedBase64 = uint8ArrayToBase64(new Uint8Array(mac));

    for (const { sig } of signatures) {
      if (sig && timingSafeEqual(expectedBase64, sig)) {
        return true;
      }
    }
  }

  return false;
}

interface PolarWebhookPayload {
  type?: string;
  data?: {
    id?: string;
    customer_id?: string | null;
    subscription_id?: string | null;
    metadata?: Record<string, unknown> | null;
    customer?: { id?: string | null } | null;
    subscription?: {
      id?: string | null;
      metadata?: Record<string, unknown> | null;
    } | null;
  };
}

export async function POST(request: Request) {
  const webhookSecret = process.env.POLAR_WEBHOOK_SECRET;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!webhookSecret || !supabaseUrl || !serviceRoleKey) {
    return NextResponse.json(
      { error: "Webhook or Supabase server configuration is missing." },
      { status: 500 }
    );
  }

  const webhookId = request.headers.get("webhook-id") ?? "";
  const webhookTimestamp = request.headers.get("webhook-timestamp") ?? "";
  const webhookSignature = request.headers.get("webhook-signature") ?? "";

  if (!webhookId || !webhookTimestamp || !webhookSignature) {
    return NextResponse.json(
      { error: "Missing Standard Webhooks headers." },
      { status: 400 }
    );
  }

  const rawBody = await request.text();

  const isValid = await verifyPolarWebhookSignature({
    rawBody,
    webhookId,
    webhookTimestamp,
    webhookSignature,
    secret: webhookSecret,
  });

  if (!isValid) {
    return NextResponse.json(
      { error: "Invalid webhook signature." },
      { status: 403 }
    );
  }

  let payload: PolarWebhookPayload;
  try {
    payload = JSON.parse(rawBody) as PolarWebhookPayload;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const eventType = payload.type ?? "";
  const data = payload.data;

  if (!data) {
    return NextResponse.json({ received: true, ignored: true });
  }

  const rawBusinessId =
    data.metadata?.business_id ?? data.subscription?.metadata?.business_id;
  const businessId =
    typeof rawBusinessId === "string" && rawBusinessId.trim()
      ? rawBusinessId.trim()
      : null;

  const polarCustomerId = data.customer_id ?? data.customer?.id ?? null;
  const polarSubscriptionId = eventType.startsWith("subscription.")
    ? (data.id ?? null)
    : (data.subscription_id ?? data.subscription?.id ?? null);

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  if (
    eventType === "subscription.created" ||
    eventType === "subscription.active" ||
    eventType === "order.paid"
  ) {
    const updatePayload: Record<string, string | null> = {
      subscription_status: "active",
    };
    if (polarCustomerId) updatePayload.polar_customer_id = polarCustomerId;
    if (polarSubscriptionId) {
      updatePayload.polar_subscription_id = polarSubscriptionId;
    }

    let query = supabaseAdmin.from("barbershops").update(updatePayload);
    if (businessId) {
      query = query.eq("id", businessId);
    } else if (polarSubscriptionId) {
      query = query.eq("polar_subscription_id", polarSubscriptionId);
    } else if (polarCustomerId) {
      query = query.eq("polar_customer_id", polarCustomerId);
    } else {
      return NextResponse.json({ received: true, skipped: "no_identifier" });
    }

    const { error } = await query;
    if (error) {
      return NextResponse.json(
        { error: "Failed to activate subscription." },
        { status: 500 }
      );
    }

    return NextResponse.json({ received: true, status: "active" });
  }

  if (
    eventType === "subscription.revoked" ||
    eventType === "subscription.canceled"
  ) {
    let query = supabaseAdmin
      .from("barbershops")
      .update({ subscription_status: "canceled" });

    if (businessId) {
      query = query.eq("id", businessId);
    } else if (polarSubscriptionId) {
      query = query.eq("polar_subscription_id", polarSubscriptionId);
    } else if (polarCustomerId) {
      query = query.eq("polar_customer_id", polarCustomerId);
    } else {
      return NextResponse.json({ received: true, skipped: "no_identifier" });
    }

    const { error } = await query;
    if (error) {
      return NextResponse.json(
        { error: "Failed to cancel subscription." },
        { status: 500 }
      );
    }

    return NextResponse.json({ received: true, status: "canceled" });
  }

  if (eventType === "subscription.past_due") {
    let query = supabaseAdmin
      .from("barbershops")
      .update({ subscription_status: "past_due" });

    if (businessId) {
      query = query.eq("id", businessId);
    } else if (polarSubscriptionId) {
      query = query.eq("polar_subscription_id", polarSubscriptionId);
    } else if (polarCustomerId) {
      query = query.eq("polar_customer_id", polarCustomerId);
    } else {
      return NextResponse.json({ received: true, skipped: "no_identifier" });
    }

    const { error } = await query;
    if (error) {
      return NextResponse.json(
        { error: "Failed to update subscription status." },
        { status: 500 }
      );
    }

    return NextResponse.json({ received: true, status: "past_due" });
  }

  return NextResponse.json({ received: true, ignored: eventType });
}
