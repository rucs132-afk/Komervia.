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
 * Verifies Dodo Payments Standard Webhooks HMAC-SHA256 signature using Web Crypto API
 * (compatible with both Node.js and Cloudflare Workers).
 */
async function verifyDodoWebhookSignature({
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

  // Dodo Payments webhook keys follow Standard Webhooks (`whsec_<base64>`).
  const candidateKeys: Uint8Array[] = [];
  if (secret.startsWith("whsec_")) {
    try {
      candidateKeys.push(base64ToUint8Array(secret.slice("whsec_".length)));
    } catch {
      // Fallback to raw UTF-8 below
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

interface DodoWebhookPayload {
  type?: string;
  data?: {
    subscription_id?: string | null;
    payment_id?: string | null;
    customer_id?: string | null;
    customer?: { customer_id?: string | null; id?: string | null } | null;
    metadata?: Record<string, unknown> | null;
  };
}

export async function POST(request: Request) {
  const webhookSecret = process.env.DODO_PAYMENTS_WEBHOOK_KEY;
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
      { status: 401 }
    );
  }

  const rawBody = await request.text();

  const isValid = await verifyDodoWebhookSignature({
    rawBody,
    webhookId,
    webhookTimestamp,
    webhookSignature,
    secret: webhookSecret,
  });

  if (!isValid) {
    return NextResponse.json(
      { error: "Invalid webhook signature." },
      { status: 401 }
    );
  }

  let payload: DodoWebhookPayload;
  try {
    payload = JSON.parse(rawBody) as DodoWebhookPayload;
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

  const rawBusinessId = data.metadata?.business_id;
  const businessId =
    typeof rawBusinessId === "string" && rawBusinessId.trim()
      ? rawBusinessId.trim()
      : null;

  const dodoCustomerId =
    data.customer_id ?? data.customer?.customer_id ?? data.customer?.id ?? null;
  const dodoSubscriptionId = data.subscription_id ?? null;

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  if (
    eventType === "subscription.active" ||
    eventType === "subscription.renewed" ||
    eventType === "payment.succeeded"
  ) {
    const updatePayload: Record<string, string | boolean | null> = {
      subscription_status: "active",
      has_used_trial: true,
    };
    if (dodoCustomerId) updatePayload.dodo_customer_id = dodoCustomerId;
    if (dodoSubscriptionId) {
      updatePayload.dodo_subscription_id = dodoSubscriptionId;
    }

    let query = supabaseAdmin.from("barbershops").update(updatePayload);
    if (businessId) {
      query = query.eq("id", businessId);
    } else if (dodoSubscriptionId) {
      query = query.eq("dodo_subscription_id", dodoSubscriptionId);
    } else if (dodoCustomerId) {
      query = query.eq("dodo_customer_id", dodoCustomerId);
    } else {
      return NextResponse.json({ received: true, skipped: "no_identifier" });
    }

    let { error } = await query;

    // Fallback if optional dodo_* or has_used_trial columns are not migrated yet
    if (error && error.code === "42703" && businessId) {
      const fallback = await supabaseAdmin
        .from("barbershops")
        .update({ subscription_status: "active" })
        .eq("id", businessId);
      error = fallback.error;
    }

    if (error) {
      return NextResponse.json(
        { error: "Failed to activate subscription." },
        { status: 500 }
      );
    }

    return NextResponse.json({ received: true, status: "active" });
  }

  if (
    eventType === "subscription.cancelled" ||
    eventType === "subscription.expired"
  ) {
    let query = supabaseAdmin
      .from("barbershops")
      .update({ subscription_status: "canceled", has_used_trial: true });

    if (businessId) {
      query = query.eq("id", businessId);
    } else if (dodoSubscriptionId) {
      query = query.eq("dodo_subscription_id", dodoSubscriptionId);
    } else if (dodoCustomerId) {
      query = query.eq("dodo_customer_id", dodoCustomerId);
    } else {
      return NextResponse.json({ received: true, skipped: "no_identifier" });
    }

    let { error } = await query;
    if (error && error.code === "42703" && businessId) {
      const fallback = await supabaseAdmin
        .from("barbershops")
        .update({ subscription_status: "canceled" })
        .eq("id", businessId);
      error = fallback.error;
    }

    if (error) {
      return NextResponse.json(
        { error: "Failed to cancel subscription." },
        { status: 500 }
      );
    }

    return NextResponse.json({ received: true, status: "canceled" });
  }

  if (
    eventType === "subscription.on_hold" ||
    eventType === "subscription.failed"
  ) {
    let query = supabaseAdmin
      .from("barbershops")
      .update({ subscription_status: "past_due", has_used_trial: true });

    if (businessId) {
      query = query.eq("id", businessId);
    } else if (dodoSubscriptionId) {
      query = query.eq("dodo_subscription_id", dodoSubscriptionId);
    } else if (dodoCustomerId) {
      query = query.eq("dodo_customer_id", dodoCustomerId);
    } else {
      return NextResponse.json({ received: true, skipped: "no_identifier" });
    }

    let { error } = await query;
    if (error && error.code === "42703" && businessId) {
      const fallback = await supabaseAdmin
        .from("barbershops")
        .update({ subscription_status: "past_due" })
        .eq("id", businessId);
      error = fallback.error;
    }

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
