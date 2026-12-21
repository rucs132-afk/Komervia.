"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  Calendar,
  CalendarX2,
  Check,
  CheckCircle2,
  Clock,
  MessageCircle,
  User,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  COUNTRIES,
  cleanPhoneForWhatsApp,
  combinePhoneWithDialCode,
  getCountryByCode,
  inferCountryFromBusiness,
} from "@/lib/countries";
import {
  findFirstAvailableDateForStaff,
  formatTime12h,
  getAvailableSlotsForStaff,
  type StaffTimeRange,
} from "@/lib/slots";
import {
  createAppointmentAction,
  type CreatedAppointmentSummary,
} from "./actions";

export interface PublicBusiness {
  id: string;
  name: string;
  slug: string;
  whatsapp_phone: string;
  business_type: string;
  description: string | null;
  accent_color: string;
  open_time: string;
  close_time: string;
}

export interface PublicService {
  id: string;
  name: string;
  duration_minutes: number;
  price_dop: number;
}

export interface PublicStaffMember {
  id: string;
  name: string;
  role: string | null;
}

interface BookingFlowProps {
  business: PublicBusiness;
  services: PublicService[];
  staffMembers: PublicStaffMember[];
  upcomingDates: string[];
  initialDate: string;
  initialAppointmentsByDate: Record<string, StaffTimeRange[]>;
  initialBlockedByDate: Record<string, StaffTimeRange[]>;
}

function formatDateCarouselChip(dateStr: string, index: number): {
  weekday: string;
  dayNumber: string;
} {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dateObj = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));

  if (index === 0) {
    return { weekday: "Hoy", dayNumber: String(d) };
  }

  const weekday = dateObj
    .toLocaleDateString("es-DO", { weekday: "short", timeZone: "UTC" })
    .replace(".", "");

  return {
    weekday: weekday.charAt(0).toUpperCase() + weekday.slice(1, 3),
    dayNumber: String(d),
  };
}

function formatFullDateEs(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dateObj = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return dateObj.toLocaleDateString("es-DO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function BookingFlow({
  business,
  services,
  staffMembers,
  upcomingDates,
  initialDate,
  initialAppointmentsByDate,
  initialBlockedByDate,
}: BookingFlowProps) {
  const accentColor = business.accent_color;
  const businessCountry = useMemo(
    () =>
      inferCountryFromBusiness({
        whatsapp_phone: business.whatsapp_phone,
      }),
    [business.whatsapp_phone]
  );
  const showStaffSelector = staffMembers.length >= 2;
  const activeStaffIds = useMemo(
    () => staffMembers.map((s) => s.id),
    [staffMembers]
  );

  const [selectedServiceId, setSelectedServiceId] = useState<string>(
    services[0]?.id ?? ""
  );
  const [selectedStaffId, setSelectedStaffId] = useState<string>(
    showStaffSelector ? "any" : (staffMembers[0]?.id ?? "any")
  );
  const [selectedDate, setSelectedDate] = useState<string>(
    initialDate || upcomingDates[0] || ""
  );
  const [selectedStartTime, setSelectedStartTime] = useState<string>("");
  const [clientName, setClientName] = useState("");
  const [clientCountryCode, setClientCountryCode] = useState<string>(
    businessCountry.code
  );
  const [clientPhone, setClientPhone] = useState("");

  const selectedClientCountry = getCountryByCode(clientCountryCode);

  const [appointmentsByDate, setAppointmentsByDate] = useState<
    Record<string, StaffTimeRange[]>
  >(initialAppointmentsByDate);
  const [blockedByDate, setBlockedByDate] = useState<
    Record<string, StaffTimeRange[]>
  >(initialBlockedByDate);
  const [syncState, setSyncState] = useState<{
    date: string;
    refreshKey: number;
    error: string | null;
  }>({
    date: initialDate || upcomingDates[0] || "",
    refreshKey: 0,
    error: null,
  });
  const [refreshKey, setRefreshKey] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    appointment: CreatedAppointmentSummary;
    service: PublicService;
  } | null>(null);

  const selectedService = useMemo(
    () => services.find((s) => s.id === selectedServiceId) ?? null,
    [services, selectedServiceId]
  );

  useEffect(() => {
    if (!selectedDate) return;
    if (syncState.date === selectedDate && syncState.refreshKey === refreshKey) {
      return;
    }

    let cancelled = false;
    const supabase = createClient();
    Promise.all([
      supabase.rpc("get_booked_slots", {
        p_business_id: business.id,
        p_date: selectedDate,
      }),
      supabase
        .from("blocked_slots")
        .select("start_time, end_time, staff_id")
        .eq("barbershop_id", business.id)
        .eq("block_date", selectedDate),
    ]).then(([appointmentsRes, blockedRes]) => {
      if (cancelled) return;
      if (appointmentsRes.error || blockedRes.error) {
        setSyncState({
          date: selectedDate,
          refreshKey,
          error: "No se pudieron cargar los horarios disponibles.",
        });
      } else {
        setAppointmentsByDate((prev) => ({
          ...prev,
          [selectedDate]: (appointmentsRes.data ?? []) as StaffTimeRange[],
        }));
        setBlockedByDate((prev) => ({
          ...prev,
          [selectedDate]: (blockedRes.data ?? []) as StaffTimeRange[],
        }));
        setSyncState({
          date: selectedDate,
          refreshKey,
          error: null,
        });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [business.id, selectedDate, refreshKey, syncState.date, syncState.refreshKey]);

  const loadingSlots =
    Boolean(selectedDate) &&
    (syncState.date !== selectedDate || syncState.refreshKey !== refreshKey);
  const slotsError = loadingSlots ? null : syncState.error;

  const availableSlots = useMemo(() => {
    if (!selectedService || !selectedDate || loadingSlots) return [];
    return getAvailableSlotsForStaff({
      open_time: business.open_time,
      close_time: business.close_time,
      duration_minutes: selectedService.duration_minutes,
      selected_date: selectedDate,
      appointments: appointmentsByDate[selectedDate] ?? [],
      blocked_slots: blockedByDate[selectedDate] ?? [],
      active_staff_ids: activeStaffIds,
      selected_staff_id: selectedStaffId,
    });
  }, [
    business.open_time,
    business.close_time,
    selectedService,
    selectedDate,
    loadingSlots,
    appointmentsByDate,
    blockedByDate,
    activeStaffIds,
    selectedStaffId,
  ]);

  function handleSelectService(service: PublicService) {
    setSelectedServiceId(service.id);
    setSelectedStartTime("");
    setSubmitError(null);

    const firstAvailable = findFirstAvailableDateForStaff({
      dates: upcomingDates,
      open_time: business.open_time,
      close_time: business.close_time,
      duration_minutes: service.duration_minutes,
      appointments_by_date: appointmentsByDate,
      blocked_by_date: blockedByDate,
      active_staff_ids: activeStaffIds,
      selected_staff_id: selectedStaffId,
    });

    if (firstAvailable && firstAvailable !== selectedDate) {
      setSelectedDate(firstAvailable);
    }
  }

  function handleSelectStaff(nextStaffId: string) {
    setSelectedStaffId(nextStaffId);
    setSelectedStartTime("");
    setSubmitError(null);

    if (!selectedService) return;
    const firstAvailable = findFirstAvailableDateForStaff({
      dates: upcomingDates,
      open_time: business.open_time,
      close_time: business.close_time,
      duration_minutes: selectedService.duration_minutes,
      appointments_by_date: appointmentsByDate,
      blocked_by_date: blockedByDate,
      active_staff_ids: activeStaffIds,
      selected_staff_id: nextStaffId,
    });

    if (firstAvailable && firstAvailable !== selectedDate) {
      setSelectedDate(firstAvailable);
    }
  }

  const effectiveSelectedStartTime = useMemo(() => {
    if (!selectedStartTime) return "";
    return availableSlots.some((s) => s.start_time === selectedStartTime)
      ? selectedStartTime
      : "";
  }, [availableSlots, selectedStartTime]);

  async function handleConfirm(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedService || !selectedDate || !effectiveSelectedStartTime) {
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    const fullClientPhone = combinePhoneWithDialCode(
      selectedClientCountry.dialCode,
      clientPhone
    );

    const result = await createAppointmentAction({
      barbershopId: business.id,
      serviceId: selectedService.id,
      staffId: showStaffSelector
        ? selectedStaffId
        : (staffMembers[0]?.id ?? null),
      appointmentDate: selectedDate,
      startTime: effectiveSelectedStartTime,
      clientName,
      clientPhone: fullClientPhone,
    });

    if (!result.ok) {
      setSubmitError(result.error);
      setSubmitting(false);
      if (result.conflict) {
        setSelectedStartTime("");
        setRefreshKey((k) => k + 1);
      }
      return;
    }

    // Fire-and-forget push notification to business owner (never blocks booking)
    void fetch("/api/push/notify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        business_id: business.id,
        client_name: result.appointment.client_name,
        service_name: selectedService.name,
        appointment_date: result.appointment.appointment_date,
        start_time: result.appointment.start_time,
      }),
    }).catch(() => {});

    setConfirmation({
      appointment: result.appointment,
      service: selectedService,
    });
    setSubmitting(false);
  }

  if (confirmation) {
    const { appointment, service } = confirmation;
    const cleanWhatsapp = cleanPhoneForWhatsApp(
      business.whatsapp_phone,
      businessCountry.dialCode
    );
    const readableDate = formatFullDateEs(appointment.appointment_date);
    const readableTime = formatTime12h(appointment.start_time);

    const whatsappMessage = [
      `Hola ${business.name}, acabo de agendar una cita:`,
      `- Servicio: ${service.name} (${service.duration_minutes} min)`,
      ...(appointment.staff_name
        ? [`- Profesional: ${appointment.staff_name}`]
        : []),
      `- Fecha: ${readableDate}`,
      `- Hora: ${readableTime}`,
      `- Nombre: ${appointment.client_name}`,
    ].join("\n");

    const whatsappUrl = `https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent(whatsappMessage)}`;

    return (
      <section className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs">
        {/* Cabecera tipo comprobante */}
        <div className="p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-200 bg-emerald-50 text-emerald-700">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <span className="mt-3 inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
            Reserva confirmada
          </span>
          <h2 className="mt-2 text-xl font-semibold tracking-tight text-zinc-950">
            Comprobante de cita
          </h2>
          <p className="mt-1 text-sm text-zinc-600">
            Envía este resumen por WhatsApp a{" "}
            <span className="font-medium text-zinc-950">{business.name}</span>.
          </p>
        </div>

        {/* Separador punteado tipo ticket */}
        <div className="relative border-t border-dashed border-zinc-200">
          <span
            aria-hidden="true"
            className="absolute -left-2.5 -top-2.5 h-5 w-5 rounded-full border border-zinc-200 bg-zinc-50"
          />
          <span
            aria-hidden="true"
            className="absolute -right-2.5 -top-2.5 h-5 w-5 rounded-full border border-zinc-200 bg-zinc-50"
          />
        </div>

        {/* Detalles del ticket */}
        <div className="p-6">
          <dl className="space-y-3 text-sm">
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-zinc-500">Negocio</dt>
              <dd className="text-right font-medium text-zinc-950">
                {business.name}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-zinc-500">Servicio</dt>
              <dd className="text-right font-medium text-zinc-950 tabular-nums">
                {service.name} ({service.duration_minutes} min)
              </dd>
            </div>
            {appointment.staff_name && (
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-zinc-500">Profesional</dt>
                <dd className="text-right font-medium text-zinc-950">
                  {appointment.staff_name}
                </dd>
              </div>
            )}
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-zinc-500">Fecha</dt>
              <dd className="text-right font-medium capitalize text-zinc-950">
                {readableDate}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-zinc-500">Horario</dt>
              <dd className="text-right font-semibold text-zinc-950 tabular-nums">
                {formatTime12h(appointment.start_time)} –{" "}
                {formatTime12h(appointment.end_time)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-zinc-500">Cliente</dt>
              <dd className="text-right font-medium text-zinc-950">
                {appointment.client_name}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-zinc-500">Teléfono</dt>
              <dd className="text-right font-medium text-zinc-950 tabular-nums">
                {appointment.client_phone}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 border-t border-zinc-100 pt-3">
              <dt className="font-medium text-zinc-600">Total estimado</dt>
              <dd className="text-right text-base font-semibold text-zinc-950 tabular-nums">
                RD$ {Number(service.price_dop).toLocaleString("es-DO")}
              </dd>
            </div>
          </dl>

          <div className="mt-6 space-y-2.5">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{ backgroundColor: accentColor }}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium text-white shadow-xs transition-opacity hover:opacity-90 active:scale-[0.99]"
            >
              <MessageCircle className="h-4 w-4" />
              Enviar confirmación por WhatsApp
            </a>

            <button
              type="button"
              onClick={() => {
                setConfirmation(null);
                setSelectedStartTime("");
                setClientName("");
                setClientPhone("");
                setRefreshKey((k) => k + 1);
              }}
              className="h-12 w-full rounded-xl border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-950 transition-colors hover:bg-zinc-50 active:scale-[0.99]"
            >
              Agendar otra cita
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (services.length === 0) {
    return (
      <section className="rounded-2xl border border-zinc-200 bg-white p-8 text-center shadow-xs">
        <p className="text-sm font-medium text-zinc-950">
          Sin servicios disponibles
        </p>
        <p className="mt-1 text-sm text-zinc-600">
          Este negocio aún no ha publicado servicios activos para reserva.
        </p>
      </section>
    );
  }

  return (
    <div className="space-y-5">
      {/* Paso 1: Servicios */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            1. Servicio
          </h2>
          <span className="text-xs text-zinc-400">Elige uno</span>
        </div>

        <div className="mt-3 space-y-2.5">
          {services.map((service) => {
            const isSelected = service.id === selectedServiceId;
            return (
              <button
                key={service.id}
                type="button"
                onClick={() => handleSelectService(service)}
                style={
                  isSelected ? { borderColor: accentColor } : undefined
                }
                className={`flex min-h-[56px] w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-all active:scale-[0.99] ${
                  isSelected
                    ? "bg-zinc-50/90 shadow-xs"
                    : "border-zinc-200 bg-white hover:border-zinc-300"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    style={
                      isSelected
                        ? {
                            backgroundColor: accentColor,
                            borderColor: accentColor,
                          }
                        : undefined
                    }
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      isSelected ? "text-white" : "border-zinc-300 bg-white"
                    }`}
                  >
                    {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-zinc-950">
                      {service.name}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-600 tabular-nums">
                      {service.duration_minutes} min
                    </p>
                  </div>
                </div>
                <span className="shrink-0 text-sm font-semibold text-zinc-950 tabular-nums">
                  RD$ {Number(service.price_dop).toLocaleString("es-DO")}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Paso opcional: Elegir profesional (solo si hay 2+ activos) */}
      {showStaffSelector && (
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Users className="h-4 w-4 text-zinc-500" />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                2. Elige profesional
              </h2>
            </div>
            <span className="text-xs text-zinc-400">Opcional</span>
          </div>

          <div className="mt-3 space-y-2">
            <button
              type="button"
              onClick={() => handleSelectStaff("any")}
              style={
                selectedStaffId === "any"
                  ? { borderColor: accentColor }
                  : undefined
              }
              className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-left transition-all active:scale-[0.99] ${
                selectedStaffId === "any"
                  ? "bg-zinc-50/90 shadow-xs"
                  : "border-zinc-200 bg-white hover:border-zinc-300"
              }`}
            >
              <div className="flex items-center gap-3">
                <span
                  style={
                    selectedStaffId === "any"
                      ? {
                          backgroundColor: accentColor,
                          borderColor: accentColor,
                        }
                      : undefined
                  }
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                    selectedStaffId === "any"
                      ? "text-white"
                      : "border-zinc-300 bg-white"
                  }`}
                >
                  {selectedStaffId === "any" && (
                    <Check className="h-3 w-3 stroke-[3]" />
                  )}
                </span>
                <div>
                  <p className="text-sm font-semibold text-zinc-950">
                    Cualquiera disponible
                  </p>
                  <p className="text-xs text-zinc-500">
                    Más horarios libres
                  </p>
                </div>
              </div>
            </button>

            {staffMembers.map((member) => {
              const isSelected = selectedStaffId === member.id;
              return (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => handleSelectStaff(member.id)}
                  style={isSelected ? { borderColor: accentColor } : undefined}
                  className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-left transition-all active:scale-[0.99] ${
                    isSelected
                      ? "bg-zinc-50/90 shadow-xs"
                      : "border-zinc-200 bg-white hover:border-zinc-300"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      style={
                        isSelected
                          ? {
                              backgroundColor: accentColor,
                              borderColor: accentColor,
                            }
                          : undefined
                      }
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                        isSelected ? "text-white" : "border-zinc-300 bg-white"
                      }`}
                    >
                      {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-zinc-950">
                        {member.name}
                      </p>
                      {member.role && (
                        <p className="text-xs text-zinc-500">{member.role}</p>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Paso Fecha (Carrusel horizontal táctil) */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Calendar className="h-4 w-4 text-zinc-500" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              {showStaffSelector ? "3. Fecha" : "2. Fecha"}
            </h2>
          </div>
          <span className="text-xs text-zinc-400">Desliza</span>
        </div>

        <div className="mt-3 flex snap-x snap-mandatory gap-2 overflow-x-auto pb-1">
          {upcomingDates.map((dateStr, idx) => {
            const { weekday, dayNumber } = formatDateCarouselChip(dateStr, idx);
            const isSelected = dateStr === selectedDate;
            return (
              <button
                key={dateStr}
                type="button"
                onClick={() => {
                  setSelectedDate(dateStr);
                  setSelectedStartTime("");
                  setSubmitError(null);
                }}
                style={
                  isSelected
                    ? {
                        backgroundColor: accentColor,
                        borderColor: accentColor,
                      }
                    : undefined
                }
                className={`flex h-16 min-w-[64px] shrink-0 snap-start flex-col items-center justify-center rounded-2xl border px-2 text-center transition-all active:scale-[0.97] ${
                  isSelected
                    ? "text-white shadow-xs"
                    : "border-zinc-200 bg-white text-zinc-950 hover:border-zinc-300"
                }`}
              >
                <span
                  className={`text-[11px] font-medium uppercase tracking-wide ${
                    isSelected ? "text-white/80" : "text-zinc-500"
                  }`}
                >
                  {weekday}
                </span>
                <span className="mt-0.5 text-lg font-semibold leading-none tabular-nums">
                  {dayNumber}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Paso 3: Horarios de 15 min */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Clock className="h-4 w-4 text-zinc-500" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              {showStaffSelector ? "4. Horario" : "3. Horario"}
            </h2>
          </div>
          {!loadingSlots && availableSlots.length > 0 && (
            <span className="text-xs text-zinc-400 tabular-nums">
              {availableSlots.length} disponibles
            </span>
          )}
        </div>

        {loadingSlots ? (
          <div className="mt-3 grid grid-cols-3 gap-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-12 animate-pulse rounded-xl border border-zinc-200 bg-zinc-50"
              />
            ))}
          </div>
        ) : slotsError ? (
          <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700">
            {slotsError}
          </p>
        ) : availableSlots.length === 0 ? (
          <div className="mt-3 flex flex-col items-center rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-6 text-center">
            <CalendarX2 className="h-6 w-6 text-zinc-400" />
            <p className="mt-2 text-sm font-medium text-zinc-950">
              No quedan cupos para este día
            </p>
            <p className="mt-1 text-xs text-zinc-600">
              Desliza arriba y selecciona otra fecha disponible.
            </p>
          </div>
        ) : (
          <div className="mt-3 grid grid-cols-3 gap-2">
            {availableSlots.map((slot) => {
              const isSelected = slot.start_time === effectiveSelectedStartTime;
              return (
                <button
                  key={slot.start_time}
                  type="button"
                  onClick={() => {
                    setSelectedStartTime(slot.start_time);
                    setSubmitError(null);
                  }}
                  style={
                    isSelected
                      ? {
                          backgroundColor: accentColor,
                          borderColor: accentColor,
                        }
                      : undefined
                  }
                  className={`flex h-12 items-center justify-center rounded-xl border px-2 text-sm font-medium tabular-nums transition-all active:scale-[0.98] ${
                    isSelected
                      ? "text-white shadow-xs"
                      : "border-zinc-200 bg-white text-zinc-950 hover:border-zinc-300"
                  }`}
                >
                  {formatTime12h(slot.start_time)}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Paso 4: Datos y confirmación */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-1.5">
          <User className="h-4 w-4 text-zinc-500" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            {showStaffSelector ? "5. Confirmación" : "4. Confirmación"}
          </h2>
        </div>

        <form onSubmit={handleConfirm} className="mt-3.5 space-y-4">
          <div>
            <label
              htmlFor="client_name"
              className="block text-sm font-medium text-zinc-950"
            >
              Tu nombre
            </label>
            <input
              id="client_name"
              type="text"
              required
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="Ej. Carlos Pérez"
              className="mt-1.5 block h-12 w-full rounded-xl border border-zinc-200 bg-white px-3.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
            />
          </div>

          <div>
            <label
              htmlFor="client_phone"
              className="block text-sm font-medium text-zinc-950"
            >
              Teléfono / WhatsApp
            </label>
            <div className="mt-1.5 flex gap-2">
              <select
                aria-label="Código de país"
                value={clientCountryCode}
                onChange={(e) => setClientCountryCode(e.target.value)}
                className="h-12 w-[112px] shrink-0 rounded-xl border border-zinc-200 bg-white px-2.5 text-sm text-zinc-950 tabular-nums focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
              >
                {COUNTRIES.map((country) => (
                  <option key={country.code} value={country.code}>
                    {country.flag} +{country.dialCode}
                  </option>
                ))}
              </select>
              <input
                id="client_phone"
                type="tel"
                required
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
                placeholder="8095550199"
                className="block h-12 w-full rounded-xl border border-zinc-200 bg-white px-3.5 text-sm text-zinc-950 tabular-nums placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
              />
            </div>
          </div>

          {submitError && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700">
              {submitError}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || !effectiveSelectedStartTime}
            style={
              effectiveSelectedStartTime && !submitting
                ? { backgroundColor: accentColor }
                : undefined
            }
            className="h-12 w-full rounded-xl bg-zinc-200 px-4 text-sm font-medium text-white shadow-xs transition-opacity hover:opacity-90 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-500"
          >
            {submitting
              ? "Confirmando..."
              : effectiveSelectedStartTime
                ? `Confirmar cita · ${formatTime12h(effectiveSelectedStartTime)}`
                : "Selecciona un horario para confirmar"}
          </button>
        </form>
      </section>
    </div>
  );
}
