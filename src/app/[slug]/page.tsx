import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Clock } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import {
  findFirstAvailableDateForStaff,
  formatTime12h,
  getUpcomingDates,
  type StaffTimeRange,
} from "@/lib/slots";
import {
  getBusinessInitials,
  getBusinessTypeLabel,
  resolveAccentColor,
} from "@/lib/business";
import { isSubscriptionActiveOrTrialing } from "@/lib/subscription";
import {
  BookingFlow,
  type PublicBusiness,
  type PublicService,
  type PublicStaffMember,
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
      "id, name, slug, whatsapp_phone, business_type, description, accent_color, logo_url, open_time, close_time, subscription_status, trial_ends_at"
    )
    .eq("slug", slug)
    .maybeSingle();

  if (!business) {
    notFound();
  }

  const isBookingEnabled = isSubscriptionActiveOrTrialing({
    subscription_status: (business.subscription_status as string | null) ?? null,
    trial_ends_at: (business.trial_ends_at as string | null) ?? null,
  });

  if (!isBookingEnabled) {
    const accentColor = resolveAccentColor(business.accent_color);
    const businessType = business.business_type ?? "barberia";
    const initials = getBusinessInitials(business.name);

    return (
      <div className="mx-auto w-full max-w-md space-y-5">
        <header className="rounded-2xl border border-zinc-200 bg-white p-6 text-center shadow-xs">
          {business.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={business.logo_url}
              alt={business.name}
              className="mx-auto h-20 w-20 rounded-2xl border border-zinc-200 object-cover shadow-xs"
            />
          ) : (
            <div
              style={{ backgroundColor: accentColor }}
              className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl text-xl font-semibold text-white shadow-xs"
            >
              {initials}
            </div>
          )}

          <span className="mt-4 inline-block rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-xs font-medium text-zinc-600">
            {getBusinessTypeLabel(businessType)}
          </span>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950">
            {business.name}
          </h1>
          <p className="mt-4 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-4 text-sm leading-relaxed text-zinc-600">
            Esta barbería no está recibiendo reservas en línea en este momento.
          </p>
        </header>
      </div>
    );
  }

  const upcomingDates = getUpcomingDates(14);
  const firstDate = upcomingDates[0];
  const lastDate = upcomingDates[upcomingDates.length - 1];

  const [servicesRes, staffRes, appointmentsRes, blockedRes] =
    await Promise.all([
      supabase
        .from("services")
        .select("id, name, duration_minutes, price_dop")
        .eq("barbershop_id", business.id)
        .eq("active", true)
        .order("name", { ascending: true }),
      supabase
        .from("staff_members")
        .select("id, name, role")
        .eq("business_id", business.id)
        .eq("active", true)
        .order("created_at", { ascending: true }),
      supabase.rpc("get_booked_slots_range", {
        p_business_id: business.id,
        p_start_date: firstDate,
        p_end_date: lastDate,
      }),
      supabase
        .from("blocked_slots")
        .select("block_date, start_time, end_time, staff_id")
        .eq("barbershop_id", business.id)
        .gte("block_date", firstDate)
        .lte("block_date", lastDate),
    ]);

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

  const services = (servicesRes.data ?? []) as PublicService[];
  const staffMembers = (staffRes.data ?? []) as PublicStaffMember[];
  const activeStaffIds = staffMembers.map((s) => s.id);

  const initialAppointmentsByDate: Record<string, StaffTimeRange[]> = {};
  for (const row of appointmentsRes.data ?? []) {
    const key = row.appointment_date as string;
    if (!initialAppointmentsByDate[key]) {
      initialAppointmentsByDate[key] = [];
    }
    initialAppointmentsByDate[key].push({
      start_time: row.start_time as string,
      end_time: row.end_time as string,
      staff_id: (row.staff_id as string | null) ?? null,
    });
  }

  const initialBlockedByDate: Record<string, StaffTimeRange[]> = {};
  for (const row of blockedRes.data ?? []) {
    const key = row.block_date as string;
    if (!initialBlockedByDate[key]) {
      initialBlockedByDate[key] = [];
    }
    initialBlockedByDate[key].push({
      start_time: row.start_time as string,
      end_time: row.end_time as string,
      staff_id: (row.staff_id as string | null) ?? null,
    });
  }

  const firstService = services[0];
  const initialDate =
    (firstService
      ? findFirstAvailableDateForStaff({
          dates: upcomingDates,
          open_time: normalizedBusiness.open_time,
          close_time: normalizedBusiness.close_time,
          duration_minutes: firstService.duration_minutes,
          appointments_by_date: initialAppointmentsByDate,
          blocked_by_date: initialBlockedByDate,
          active_staff_ids: activeStaffIds,
          selected_staff_id:
            staffMembers.length >= 2 ? "any" : (staffMembers[0]?.id ?? null),
        })
      : null) ?? firstDate;

  return (
    <div className="mx-auto w-full max-w-md space-y-5">
      <header className="rounded-2xl border border-zinc-200 bg-white p-6 text-center shadow-xs">
        {business.logo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={business.logo_url}
            alt={normalizedBusiness.name}
            className="mx-auto h-20 w-20 rounded-2xl border border-zinc-200 bg-white object-cover shadow-xs"
          />
        ) : (
          <div
            style={{ backgroundColor: normalizedBusiness.accent_color }}
            className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl text-2xl font-semibold tracking-tight text-white shadow-xs"
          >
            {getBusinessInitials(normalizedBusiness.name)}
          </div>
        )}

        <div className="mt-4">
          <span className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-xs font-medium text-zinc-600">
            {getBusinessTypeLabel(normalizedBusiness.business_type)}
          </span>
        </div>

        <h1 className="mt-2.5 text-2xl font-semibold tracking-tight text-zinc-950">
          {normalizedBusiness.name}
        </h1>

        {normalizedBusiness.description && (
          <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">
            {normalizedBusiness.description}
          </p>
        )}

        <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-zinc-100 pt-3.5 text-xs text-zinc-600 tabular-nums">
          <Clock className="h-3.5 w-3.5 text-zinc-500" />
          <span>
            Horario: {formatTime12h(normalizedBusiness.open_time)} –{" "}
            {formatTime12h(normalizedBusiness.close_time)}
          </span>
        </div>
      </header>

      <BookingFlow
        business={normalizedBusiness}
        services={services}
        staffMembers={staffMembers}
        upcomingDates={upcomingDates}
        initialDate={initialDate}
        initialAppointmentsByDate={initialAppointmentsByDate}
        initialBlockedByDate={initialBlockedByDate}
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
