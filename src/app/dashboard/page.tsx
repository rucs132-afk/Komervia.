import { Suspense } from "react";
import { redirect } from "next/navigation";
import { CalendarCheck2, Clock, Phone } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatTime12h, getNextWorkingDate } from "@/lib/slots";
import { getBusinessTypeLabel, resolveAccentColor } from "@/lib/business";
import { inferCountryFromBusiness } from "@/lib/countries";
import { BusinessSettings } from "./business-settings";
import {
  DailyOperations,
  type DashboardAppointment,
  type DashboardBlockedSlot,
} from "./daily-operations";
import { DashboardTabs } from "./dashboard-tabs";
import { BarbershopOnboardingForm } from "./onboarding-form";
import { PublicLinkBar } from "./public-link-bar";
import { ServicesManager, type ServiceItem } from "./services-manager";
import { SignOutButton } from "./sign-out-button";
import { StaffManager, type StaffMemberItem } from "./staff-manager";
import { SubscriptionBanner } from "./subscription-banner";

function computeTrialState(
  subscriptionStatus: string,
  trialEndsAt: string | null
) {
  const nowMs = new Date().getTime();
  const trialEndsAtMs = trialEndsAt
    ? new Date(trialEndsAt).getTime()
    : nowMs + 14 * 24 * 60 * 60 * 1000;
  const msRemaining = trialEndsAtMs - nowMs;
  const trialDaysRemaining = Math.max(
    0,
    Math.ceil(msRemaining / (1000 * 60 * 60 * 24))
  );
  const isSubscriptionLocked =
    subscriptionStatus !== "active" &&
    (subscriptionStatus === "canceled" ||
      subscriptionStatus === "past_due" ||
      msRemaining <= 0);
  return { trialDaysRemaining, isSubscriptionLocked };
}

async function DashboardContent() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: business } = await supabase
    .from("barbershops")
    .select(
      "id, name, slug, whatsapp_phone, business_type, description, accent_color, logo_url, open_time, close_time, subscription_status, trial_ends_at"
    )
    .eq("id", user.id)
    .maybeSingle();

  if (!business) {
    return (
      <div className="mx-auto w-full max-w-2xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs sm:p-6">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600">
              <CalendarCheck2 className="h-3.5 w-3.5 text-zinc-950" />
              Komervia
            </p>
            <h1 className="mt-1 text-xl font-semibold tracking-tight text-zinc-950">
              Configuración inicial
            </h1>
            <p className="text-sm text-zinc-600">{user.email}</p>
          </div>
          <SignOutButton />
        </header>

        <BarbershopOnboardingForm userId={user.id} />
      </div>
    );
  }

  const openTime = business.open_time ?? "09:00";
  const closeTime = business.close_time ?? "20:00";
  const subscriptionStatus =
    (business.subscription_status as string | null) ?? "trialing";
  const { trialDaysRemaining, isSubscriptionLocked } = computeTrialState(
    subscriptionStatus,
    (business.trial_ends_at as string | null) ?? null
  );
  const polarCheckoutUrl = process.env.NEXT_PUBLIC_POLAR_CHECKOUT_URL ?? "";

  const {
    date: defaultAgendaDate,
    todayDate,
    isNextWorkday,
  } = getNextWorkingDate({
    open_time: openTime,
    close_time: closeTime,
  });

  const [servicesRes, staffRes, appointmentsRes, blockedRes] = await Promise.all([
    supabase
      .from("services")
      .select("id, barbershop_id, name, duration_minutes, price_dop, active")
      .eq("barbershop_id", business.id)
      .order("name", { ascending: true }),
    supabase
      .from("staff_members")
      .select("id, business_id, name, role, active")
      .eq("business_id", business.id)
      .order("created_at", { ascending: true }),
    supabase
      .from("appointments")
      .select(
        "id, service_id, staff_id, client_name, client_phone, appointment_date, start_time, end_time, status"
      )
      .eq("barbershop_id", business.id)
      .eq("appointment_date", defaultAgendaDate)
      .order("start_time", { ascending: true }),
    supabase
      .from("blocked_slots")
      .select("id, staff_id, block_date, start_time, end_time, reason")
      .eq("barbershop_id", business.id)
      .eq("block_date", defaultAgendaDate)
      .order("start_time", { ascending: true }),
  ]);

  const services = (servicesRes.data ?? []) as ServiceItem[];
  const staffMembers = (staffRes.data ?? []) as StaffMemberItem[];
  const appointments = (appointmentsRes.data ?? []) as DashboardAppointment[];
  const blockedSlots = (blockedRes.data ?? []) as DashboardBlockedSlot[];

  const serviceNamesById: Record<string, string> = {};
  for (const s of services) {
    serviceNamesById[s.id] = s.name;
  }

  const accentColor = resolveAccentColor(business.accent_color);
  const businessType = business.business_type ?? "barberia";
  const inferredCountry = inferCountryFromBusiness({
    whatsapp_phone: business.whatsapp_phone,
  });

  return (
    <div className="mx-auto w-full max-w-2xl space-y-5">
      <header className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600">
                <CalendarCheck2 className="h-3.5 w-3.5 text-zinc-950" />
                Komervia
              </span>
              <span className="rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-xs font-medium text-zinc-600">
                {getBusinessTypeLabel(businessType)}
              </span>
            </div>

            <h1 className="text-2xl font-semibold tracking-tight text-zinc-950">
              {business.name}
            </h1>

            {business.description && (
              <p className="text-sm text-zinc-600">{business.description}</p>
            )}

            <div className="flex flex-wrap gap-2 pt-1 text-xs text-zinc-600 tabular-nums">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5">
                <Clock className="h-3.5 w-3.5 text-zinc-950" />
                {formatTime12h(openTime)} – {formatTime12h(closeTime)}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5">
                <Phone className="h-3.5 w-3.5 text-zinc-950" />
                {business.whatsapp_phone}
              </span>
            </div>
          </div>
          <SignOutButton />
        </div>
      </header>

      <PublicLinkBar slug={business.slug} accentColor={accentColor} />

      <SubscriptionBanner
        businessId={business.id}
        userEmail={user.email ?? ""}
        subscriptionStatus={subscriptionStatus}
        trialDaysRemaining={trialDaysRemaining}
        isLocked={isSubscriptionLocked}
        accentColor={accentColor}
        checkoutBaseUrl={polarCheckoutUrl}
      />

      {!isSubscriptionLocked && (
        <DashboardTabs
          accentColor={accentColor}
          agendaPanel={
            <DailyOperations
              barbershopId={business.id}
              barbershopName={business.name}
              barbershopSlug={business.slug}
              defaultDialCode={inferredCountry.dialCode}
              accentColor={accentColor}
              openTime={openTime}
              closeTime={closeTime}
              todayDate={todayDate}
              initialDate={defaultAgendaDate}
              defaultIsNextWorkday={isNextWorkday}
              initialAppointments={appointments}
              initialBlockedSlots={blockedSlots}
              serviceNamesById={serviceNamesById}
              staffMembers={staffMembers}
            />
          }
          teamPanel={
            <StaffManager
              businessId={business.id}
              accentColor={accentColor}
              initialStaff={staffMembers}
            />
          }
          servicesPanel={
            <ServicesManager
              barbershopId={business.id}
              accentColor={accentColor}
              initialServices={services}
            />
          }
          businessPanel={
            <BusinessSettings
              business={{
                id: business.id,
                name: business.name,
                business_type: businessType,
                description: business.description,
                accent_color: accentColor,
                logo_url: business.logo_url ?? null,
                whatsapp_phone: business.whatsapp_phone,
                open_time: openTime,
                close_time: closeTime,
              }}
            />
          }
        />
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <main className="min-h-screen bg-zinc-50 px-4 py-6 text-zinc-950 sm:py-10">
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-2xl space-y-5">
            <div className="h-36 animate-pulse rounded-2xl border border-zinc-200 bg-white shadow-xs" />
            <div className="h-28 animate-pulse rounded-2xl border border-zinc-200 bg-white shadow-xs" />
            <div className="h-14 animate-pulse rounded-2xl border border-zinc-200 bg-white shadow-xs" />
            <div className="h-64 animate-pulse rounded-2xl border border-zinc-200 bg-white shadow-xs" />
          </div>
        }
      >
        <DashboardContent />
      </Suspense>
    </main>
  );
}
