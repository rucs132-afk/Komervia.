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
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  formatTime12h,
  getAvailableSlots,
  type TimeRange,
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

interface BookingFlowProps {
  business: PublicBusiness;
  services: PublicService[];
  upcomingDates: string[];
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
  upcomingDates,
}: BookingFlowProps) {
  const accentColor = business.accent_color;
  const [selectedServiceId, setSelectedServiceId] = useState<string>(
    services[0]?.id ?? ""
  );
  const [selectedDate, setSelectedDate] = useState<string>(
    upcomingDates[0] ?? ""
  );
  const [selectedStartTime, setSelectedStartTime] = useState<string>("");
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");

  const [availability, setAvailability] = useState<{
    date: string;
    refreshKey: number;
    appointments: TimeRange[];
    blocked: TimeRange[];
    error: string | null;
  }>({
    date: "",
    refreshKey: -1,
    appointments: [],
    blocked: [],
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
    let cancelled = false;

    const supabase = createClient();
    Promise.all([
      supabase
        .from("appointments")
        .select("start_time, end_time")
        .eq("barbershop_id", business.id)
        .eq("appointment_date", selectedDate)
        .eq("status", "confirmed"),
      supabase
        .from("blocked_slots")
        .select("start_time, end_time")
        .eq("barbershop_id", business.id)
        .eq("block_date", selectedDate),
    ]).then(([appointmentsRes, blockedRes]) => {
      if (cancelled) return;
      if (appointmentsRes.error || blockedRes.error) {
        setAvailability({
          date: selectedDate,
          refreshKey,
          appointments: [],
          blocked: [],
          error: "No se pudieron cargar los horarios disponibles.",
        });
      } else {
        setAvailability({
          date: selectedDate,
          refreshKey,
          appointments: (appointmentsRes.data ?? []) as TimeRange[],
          blocked: (blockedRes.data ?? []) as TimeRange[],
          error: null,
        });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [business.id, selectedDate, refreshKey]);

  const loadingSlots =
    Boolean(selectedDate) &&
    (availability.date !== selectedDate ||
      availability.refreshKey !== refreshKey);
  const slotsError = loadingSlots ? null : availability.error;

  const availableSlots = useMemo(() => {
    if (!selectedService || !selectedDate || loadingSlots) return [];
    return getAvailableSlots({
      open_time: business.open_time,
      close_time: business.close_time,
      duration_minutes: selectedService.duration_minutes,
      selected_date: selectedDate,
      confirmed_appointments: availability.appointments,
      blocked_slots: availability.blocked,
    });
  }, [
    business.open_time,
    business.close_time,
    selectedService,
    selectedDate,
    loadingSlots,
    availability.appointments,
    availability.blocked,
  ]);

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

    const result = await createAppointmentAction({
      barbershopId: business.id,
      serviceId: selectedService.id,
      appointmentDate: selectedDate,
      startTime: effectiveSelectedStartTime,
      clientName,
      clientPhone,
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

    setConfirmation({
      appointment: result.appointment,
      service: selectedService,
    });
    setSubmitting(false);
  }

  if (confirmation) {
    const { appointment, service } = confirmation;
    const cleanWhatsapp = business.whatsapp_phone.replace(/\D/g, "");
    const readableDate = formatFullDateEs(appointment.appointment_date);
    const readableTime = formatTime12h(appointment.start_time);

    const whatsappMessage = [
      `Hola ${business.name}, acabo de agendar una cita:`,
      `- Servicio: ${service.name} (${service.duration_minutes} min)`,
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
                onClick={() => {
                  setSelectedServiceId(service.id);
                  setSelectedStartTime("");
                  setSubmitError(null);
                }}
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

      {/* Paso 2: Fecha (Carrusel horizontal táctil) */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Calendar className="h-4 w-4 text-zinc-500" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              2. Fecha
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
              3. Horario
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
            4. Confirmación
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
            <input
              id="client_phone"
              type="tel"
              required
              value={clientPhone}
              onChange={(e) => setClientPhone(e.target.value)}
              placeholder="Ej. 8095550199"
              className="mt-1.5 block h-12 w-full rounded-xl border border-zinc-200 bg-white px-3.5 text-sm text-zinc-950 tabular-nums placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
            />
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
