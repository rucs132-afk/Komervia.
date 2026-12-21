import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { formatTime12h } from "@/lib/slots";
import { sendWebPush } from "@/lib/web-push";

interface NotifyBody {
  business_id?: string;
  client_name?: string;
  service_name?: string;
  appointment_date?: string;
  start_time?: string;
}

export async function POST(request: Request) {
  const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY;
  const vapidSubject = process.env.VAPID_SUBJECT || "mailto:hola@komervia.lat";
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (
    !vapidPublicKey ||
    !vapidPrivateKey ||
    !supabaseUrl ||
    !serviceRoleKey
  ) {
    return NextResponse.json({ sent: 0, skipped: "not_configured" });
  }

  let body: NotifyBody;
  try {
    body = (await request.json()) as NotifyBody;
  } catch {
    return NextResponse.json({ sent: 0, skipped: "invalid_json" });
  }

  const businessId = body.business_id?.trim();
  if (!businessId) {
    return NextResponse.json({ sent: 0, skipped: "missing_business_id" });
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const { data: subscriptions, error } = await supabaseAdmin
    .from("push_subscriptions")
    .select("id, endpoint, p256dh, auth")
    .eq("business_id", businessId);

  if (error || !subscriptions || subscriptions.length === 0) {
    return NextResponse.json({ sent: 0 });
  }

  const clientName = body.client_name?.trim() || "Un cliente";
  const serviceName = body.service_name?.trim() || "un servicio";
  const timeLabel = body.start_time ? formatTime12h(body.start_time) : "";
  const dateLabel = body.appointment_date || "";

  const notificationBody = timeLabel
    ? `${clientName} reservó ${serviceName} · ${dateLabel} a las ${timeLabel}`
    : `${clientName} reservó ${serviceName}`;

  const expiredIds: string[] = [];
  let sentCount = 0;

  await Promise.all(
    subscriptions.map(async (sub) => {
      try {
        const result = await sendWebPush({
          subscription: {
            endpoint: sub.endpoint as string,
            p256dh: sub.p256dh as string,
            auth: sub.auth as string,
          },
          payload: {
            title: "Nueva cita en Komervia",
            body: notificationBody,
            url: "/dashboard",
          },
          vapidPublicKey,
          vapidPrivateKey,
          vapidSubject,
        });

        if (result.ok) {
          sentCount += 1;
        } else if (result.status === 404 || result.status === 410) {
          expiredIds.push(sub.id as string);
        }
      } catch {
        // Never fail booking flow if a push provider request errors out
      }
    })
  );

  if (expiredIds.length > 0) {
    await supabaseAdmin
      .from("push_subscriptions")
      .delete()
      .in("id", expiredIds);
  }

  return NextResponse.json({ sent: sentCount, cleaned: expiredIds.length });
}
