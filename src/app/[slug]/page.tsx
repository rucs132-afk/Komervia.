import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Clock } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatTime12h, getUpcomingDates } from "@/lib/slots";
import { getBusinessTypeLabel, resolveAccentColor } from "@/lib/business";
import {
  BookingFlow,
  type PublicBusiness,
  type PublicService,
} from "./booking-flow";

interface BusinessPageProps {
  params: Promise<{ slug: string }>;
}

async function BusinessBookingContent({ params }: BusinessPageProps) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: business } = await supabase
    .from("barbershops")
    .select(
      "id, name, slug, whatsapp_phone, business_type, description, accent_color, open_time, close_time"
    )
    .eq("slug", slug)
    .maybeSingle();

  if (!business) {
    notFound();
  }

  const { data: services } = await supabase
    .from("services")
    .select("id, name, duration_minutes, price_dop")
    .eq("barbershop_id", business.id)
    .eq("active", true)
    .order("name", { ascending: true });

  const normalizedBusiness: PublicBusiness = {
    id: business.id,
    name: business.name,
    slug: business.slug,
    whatsapp_phone: business.whatsapp_phone,
    business_type: business.business_type ?? "barberia",
    description: business.description ?? null,
    accent_color: resolveAccentColor(business.accent_color),
    open_time: business.open_time ?? "09:00",
    close_time: business.close_time ?? "20:00",
  };

  const upcomingDates = getUpcomingDates(14);

  return (
    <div className="mx-auto w-full max-w-md space-y-5">
      <header className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-xs font-medium text-zinc-600">
            {getBusinessTypeLabel(normalizedBusiness.business_type)}
          </span>
          <span
            style={{ backgroundColor: normalizedBusiness.accent_color }}
            className="h-2 w-2 rounded-full"
            aria-hidden="true"
          />
        </div>

        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-zinc-950">
          {normalizedBusiness.name}
        </h1>

        {normalizedBusiness.description && (
          <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">
            {normalizedBusiness.description}
          </p>
        )}

        <div className="mt-4 flex items-center gap-1.5 border-t border-zinc-100 pt-3.5 text-xs text-zinc-600 tabular-nums">
          <Clock className="h-3.5 w-3.5 text-zinc-500" />
          <span>
            Horario: {formatTime12h(normalizedBusiness.open_time)} –{" "}
            {formatTime12h(normalizedBusiness.close_time)}
          </span>
        </div>
      </header>

      <BookingFlow
        business={normalizedBusiness}
        services={(services ?? []) as PublicService[]}
        upcomingDates={upcomingDates}
      />

      <footer className="pb-6 pt-2 text-center text-xs text-zinc-500">
        Reservas online impulsadas por{" "}
        <span className="font-medium text-zinc-950">Komervia</span>
      </footer>
    </div>
  );
}

export default function BusinessPage(props: BusinessPageProps) {
  return (
    <main className="min-h-screen bg-zinc-50 px-4 py-6 text-zinc-950 sm:py-10">
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-md space-y-4">
            <div className="h-36 animate-pulse rounded-2xl border border-zinc-200 bg-white shadow-xs" />
            <div className="h-44 animate-pulse rounded-2xl border border-zinc-200 bg-white shadow-xs" />
            <div className="h-32 animate-pulse rounded-2xl border border-zinc-200 bg-white shadow-xs" />
          </div>
        }
      >
        <BusinessBookingContent params={props.params} />
      </Suspense>
    </main>
  );
}
