import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

interface SubscribeBody {
  endpoint?: string;
  keys?: {
    p256dh?: string;
    auth?: string;
  };
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "No autenticado." },
      { status: 401 }
    );
  }

  let body: SubscribeBody;
  try {
    body = (await request.json()) as SubscribeBody;
  } catch {
    return NextResponse.json(
      { error: "Solicitud inválida." },
      { status: 400 }
    );
  }

  const endpoint = body.endpoint?.trim();
  const p256dh = body.keys?.p256dh?.trim();
  const auth = body.keys?.auth?.trim();

  if (!endpoint || !p256dh || !auth) {
    return NextResponse.json(
      { error: "Faltan datos de la suscripción push." },
      { status: 400 }
    );
  }

  const { data: business } = await supabase
    .from("barbershops")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();

  if (!business) {
    return NextResponse.json(
      { error: "No se encontró el negocio asociado a tu cuenta." },
      { status: 404 }
    );
  }

  const { error: upsertError } = await supabase
    .from("push_subscriptions")
    .upsert(
      {
        business_id: business.id,
        user_id: user.id,
        endpoint,
        p256dh,
        auth,
      },
      { onConflict: "endpoint" }
    );

  if (upsertError) {
    return NextResponse.json(
      { error: "No se pudo guardar la suscripción de notificaciones." },
      { status: 500 }
    );
  }

  return NextResponse.json({ subscribed: true });
}
