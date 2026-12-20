import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const DODO_CHECKOUTS_URL = "https://live.dodopayments.com/checkouts";
const CHECKOUT_RETURN_URL =
  "https://www.komervia.lat/dashboard?checkout=success";

interface DodoCheckoutResponse {
  checkout_url?: string;
  url?: string;
  session_id?: string;
  message?: string;
  error?: string;
}

export async function POST() {
  const apiKey = process.env.DODO_PAYMENTS_API_KEY;
  const productId = process.env.DODO_PRODUCT_ID;

  if (!apiKey || !productId) {
    return NextResponse.json(
      {
        error:
          "La pasarela de pagos aún no está configurada en el servidor. Inténtalo más tarde o escribe a soporte@komervia.lat.",
      },
      { status: 500 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "No autenticado. Inicia sesión para continuar." },
      { status: 401 }
    );
  }

  let business: {
    id: string;
    name: string;
    subscription_status?: string | null;
    has_used_trial?: boolean | null;
  } | null = null;

  const { data: businessWithTrial, error: businessError } = await supabase
    .from("barbershops")
    .select("id, name, subscription_status, has_used_trial")
    .eq("id", user.id)
    .maybeSingle();

  if (businessError && businessError.code === "42703") {
    // Fallback if 005_trial_guard.sql has not been applied yet
    const fallback = await supabase
      .from("barbershops")
      .select("id, name, subscription_status")
      .eq("id", user.id)
      .maybeSingle();
    if (fallback.error || !fallback.data) {
      return NextResponse.json(
        { error: "No se encontró el negocio asociado a tu cuenta." },
        { status: 404 }
      );
    }
    business = fallback.data;
  } else if (businessError || !businessWithTrial) {
    return NextResponse.json(
      { error: "No se encontró el negocio asociado a tu cuenta." },
      { status: 404 }
    );
  } else {
    business = businessWithTrial;
  }

  const hasUsedTrial =
    Boolean(business.has_used_trial) ||
    business.subscription_status === "active" ||
    business.subscription_status === "canceled" ||
    business.subscription_status === "past_due";

  const payload: {
    product_cart: Array<{ product_id: string; quantity: number }>;
    subscription_data: { trial_period_days: number };
    return_url: string;
    metadata: { business_id: string; user_id: string };
    customer?: { email: string; name?: string };
  } = {
    product_cart: [
      {
        product_id: productId,
        quantity: 1,
      },
    ],
    subscription_data: {
      trial_period_days: hasUsedTrial ? 0 : 14,
    },
    return_url: CHECKOUT_RETURN_URL,
    metadata: {
      business_id: business.id,
      user_id: user.id,
    },
  };

  if (user.email) {
    payload.customer = {
      email: user.email,
      ...(business.name ? { name: business.name } : {}),
    };
  }

  let dodoResponse: Response;
  try {
    dodoResponse = await fetch(DODO_CHECKOUTS_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
  } catch {
    return NextResponse.json(
      {
        error:
          "No pudimos conectar con el procesador de pagos. Intenta nuevamente en unos segundos.",
      },
      { status: 502 }
    );
  }

  let data: DodoCheckoutResponse | null = null;
  try {
    data = (await dodoResponse.json()) as DodoCheckoutResponse;
  } catch {
    data = null;
  }

  if (!dodoResponse.ok) {
    return NextResponse.json(
      {
        error:
          data?.message ??
          data?.error ??
          "No se pudo iniciar la sesión de pago. Intenta nuevamente.",
      },
      { status: 502 }
    );
  }

  const checkoutUrl = data?.checkout_url ?? data?.url;
  if (!checkoutUrl) {
    return NextResponse.json(
      {
        error:
          "El procesador de pagos no devolvió una URL de checkout válida.",
      },
      { status: 502 }
    );
  }

  return NextResponse.json({ url: checkoutUrl });
}
