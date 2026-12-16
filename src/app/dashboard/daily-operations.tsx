"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  Ban,
  Calendar,
  MessageCircle,
  Trash2,
  XCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatTime12h, minutesToTime, timeToMinutes } from "@/lib/slots";

export interface DashboardAppointment {
  id: string;
  service_id: string;
  client_name: string;
  client_phone: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  status: string;
}

export interface DashboardBlockedSlot {
  id: string;
  block_date: string;
  start_time: string;
  end_time: string;
  reason: string | null;
}

interface DailyOperationsProps {
  barbershopId: string;
  barbershopName: string;
  accentColor: string;
  openTime: string;
  closeTime: string;
  todayDate: string;
  initialAppointments: DashboardAppointment[];
  initialBlockedSlots: DashboardBlockedSlot[];
  serviceNamesById: Record<string, string>;
}

function buildQuarterHourOptions(openTime: string, closeTime: string): string[] {
  const start = Math.floor(timeToMinutes(openTime) / 15) * 15;
  const end = Math.ceil(timeToMinutes(closeTime) / 15) * 15;
  const safeStart = Math.max(0, Math.min(start, 23 * 60 + 45));
  const safeEnd = Math.max(safeStart + 15, Math.min(end, 24 * 60));

  const options: string[] = [];
  for (let m = safeStart; m <= safeEnd; m += 15) {
    if (m === 24 * 60) continue;
    options.push(minutesToTime(m));
  }
  return options;
}

function normalizeWhatsAppPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10 && /^(809|829|849)/.test(digits)) {
    return `1${digits}`;
  }
  return digits;
}

export function DailyOperations({
  barbershopId,
  barbershopName,
  accentColor,
  openTime,
  closeTime,
  todayDate,
  initialAppointments,
  initialBlockedSlots,
  serviceNamesById,
}: DailyOperationsProps) {
  const [selectedDate, setSelectedDate] = useState(todayDate);
  const [dayData, setDayData] = useState<{
    date: string;
    refreshKey: number;
    appointments: DashboardAppointment[];
    blockedSlots: DashboardBlockedSlot[];
    error: string | null;
  }>({
    date: todayDate,
    refreshKey: 0,
    appointments: initialAppointments,
    blockedSlots: initialBlockedSlots,
    error: null,
  });
  const [refreshKey, setRefreshKey] = useState(0);

  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const timeOptions = useMemo(
    () => buildQuarterHourOptions(openTime, closeTime),
    [openTime, closeTime]
  );
  const [blockDate, setBlockDate] = useState(todayDate);
  const [blockStart, setBlockStart] = useState(timeOptions[0] ?? "12:00");
  const [blockEnd, setBlockEnd] = useState(
    timeOptions[Math.min(4, timeOptions.length - 1)] ?? "13:00"
  );
  const [blockReason, setBlockReason] = useState("");
  const [savingBlock, setSavingBlock] = useState(false);
  const [deletingBlockId, setDeletingBlockId] = useState<string | null>(null);
  const [blockError, setBlockError] = useState<string | null>(null);

  useEffect(() => {
    if (
      dayData.date === selectedDate &&
      dayData.refreshKey === refreshKey
    ) {
      return;
    }

    let cancelled = false;
    const supabase = createClient();

    Promise.all([
      supabase
        .from("appointments")
        .select(
          "id, service_id, client_name, client_phone, appointment_date, start_time, end_time, status"
        )
        .eq("barbershop_id", barbershopId)
        .eq("appointment_date", selectedDate)
        .order("start_time", { ascending: true }),
      supabase
        .from("blocked_slots")
        .select("id, block_date, start_time, end_time, reason")
        .eq("barbershop_id", barbershopId)
        .eq("block_date", selectedDate)
        .order("start_time", { ascending: true }),
    ]).then(([appointmentsRes, blockedRes]) => {
      if (cancelled) return;
      if (appointmentsRes.error || blockedRes.error) {
        setDayData({
          date: selectedDate,
          refreshKey,
          appointments: [],
          blockedSlots: [],
          error: "No se pudo cargar la agenda de esa fecha.",
        });
      } else {
        setDayData({
          date: selectedDate,
          refreshKey,
          appointments: (appointmentsRes.data ?? []) as DashboardAppointment[],
          blockedSlots: (blockedRes.data ?? []) as DashboardBlockedSlot[],
          error: null,
        });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [barbershopId, selectedDate, refreshKey, dayData.date, dayData.refreshKey]);

  const loadingDay =
    dayData.date !== selectedDate || dayData.refreshKey !== refreshKey;

  function handleDateChange(nextDate: string) {
    if (!nextDate) return;
    setSelectedDate(nextDate);
    setBlockDate(nextDate);
    setActionError(null);
    setBlockError(null);
  }

  async function handleCancelAppointment(appointmentId: string) {
    setCancellingId(appointmentId);
    setActionError(null);

    const supabase = createClient();
    const { error } = await supabase
      .from("appointments")
      .update({ status: "cancelled" })
      .eq("id", appointmentId)
      .eq("barbershop_id", barbershopId);

    if (error) {
      setActionError(error.message);
      setCancellingId(null);
      return;
    }

    setDayData((prev) => ({
      ...prev,
      appointments: prev.appointments.map((appt) =>
        appt.id === appointmentId ? { ...appt, status: "cancelled" } : appt
      ),
    }));
    setCancellingId(null);
  }

  async function handleAddBlock(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBlockError(null);

    if (timeToMinutes(blockEnd) <= timeToMinutes(blockStart)) {
      setBlockError("La hora de fin debe ser posterior a la hora de inicio.");
      return;
    }

    setSavingBlock(true);
    const supabase = createClient();
    const { error } = await supabase.from("blocked_slots").insert({
      barbershop_id: barbershopId,
      block_date: blockDate,
      start_time: blockStart,
      end_time: blockEnd,
      reason: blockReason.trim() || null,
    });

    if (error) {
      setBlockError(error.message);
      setSavingBlock(false);
      return;
    }

    setBlockReason("");
    setSavingBlock(false);
    if (blockDate !== selectedDate) {
      setSelectedDate(blockDate);
    }
    setRefreshKey((k) => k + 1);
  }

  async function handleDeleteBlock(blockId: string) {
    setDeletingBlockId(blockId);
    setBlockError(null);

    const supabase = createClient();
    const { error } = await supabase
      .from("blocked_slots")
      .delete()
      .eq("id", blockId)
      .eq("barbershop_id", barbershopId);

    if (error) {
      setBlockError(error.message);
      setDeletingBlockId(null);
      return;
    }

    setDayData((prev) => ({
      ...prev,
      blockedSlots: prev.blockedSlots.filter((b) => b.id !== blockId),
    }));
    setDeletingBlockId(null);
  }

  return (
    <div className="space-y-6">
      {/* Agenda de citas */}
      <section className="rounded-2xl border border-[#E4E4E7] bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#52525B]" />
              <h2 className="text-lg font-semibold text-[#09090B]">
                Agenda de citas
              </h2>
            </div>
            <p className="mt-1 text-sm text-[#52525B]">
              Reservas ordenadas por horario para el día seleccionado.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="agenda_date" className="sr-only">
              Fecha
            </label>
            <input
              id="agenda_date"
              type="date"
              value={selectedDate}
              onChange={(e) => handleDateChange(e.target.value)}
              className="h-12 flex-1 rounded-xl border border-[#E4E4E7] bg-white px-3.5 text-sm text-[#09090B] focus:border-[#18181B] focus:outline-none focus:ring-1 focus:ring-[#18181B] sm:flex-none"
            />
            {selectedDate !== todayDate && (
              <button
                type="button"
                onClick={() => handleDateChange(todayDate)}
                className="h-12 rounded-xl border border-[#E4E4E7] bg-white px-4 text-sm font-medium text-[#09090B] transition-colors hover:bg-zinc-50"
              >
                Hoy
              </button>
            )}
          </div>
        </div>

        {(dayData.error || actionError) && (
          <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700">
            {dayData.error ?? actionError}
          </p>
        )}

        <div className="mt-5">
          {loadingDay ? (
            <div className="space-y-2.5">
              <div className="h-24 animate-pulse rounded-xl border border-[#E4E4E7] bg-[#FAFAFA]" />
              <div className="h-24 animate-pulse rounded-xl border border-[#E4E4E7] bg-[#FAFAFA]" />
            </div>
          ) : dayData.appointments.length === 0 ? (
            <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-5 text-center">
              <p className="text-sm font-medium text-[#09090B]">
                Sin citas para esta fecha
              </p>
              <p className="mt-1 text-xs text-[#52525B]">
                Comparte tu enlace público para empezar a recibir reservas.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {dayData.appointments.map((appt) => {
                const isConfirmed = appt.status === "confirmed";
                const serviceName =
                  serviceNamesById[appt.service_id] ?? "Servicio";
                const waPhone = normalizeWhatsAppPhone(appt.client_phone);
                const waMessage = `Hola ${appt.client_name}, te escribimos de ${barbershopName} respecto a tu cita de ${serviceName} (${formatTime12h(appt.start_time)}).`;
                const waUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(waMessage)}`;

                return (
                  <li
                    key={appt.id}
                    className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#09090B] tabular-nums">
                        {formatTime12h(appt.start_time)} –{" "}
                        {formatTime12h(appt.end_time)}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          isConfirmed
                            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                            : "border-red-200 bg-red-50 text-red-700"
                        }`}
                      >
                        {isConfirmed ? "Confirmada" : "Cancelada"}
                      </span>
                    </div>

                    <p className="mt-2 text-sm text-[#52525B]">
                      <span className="font-semibold text-[#09090B]">
                        {appt.client_name}
                      </span>{" "}
                      · {serviceName}
                    </p>
                    <p className="mt-0.5 text-xs text-[#52525B] tabular-nums">
                      Tel: {appt.client_phone}
                    </p>

                    <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {waPhone && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-[#E4E4E7] bg-white px-4 text-sm font-medium text-[#09090B] transition-colors hover:bg-zinc-50 active:scale-[0.99]"
                        >
                          <MessageCircle className="h-4 w-4 text-emerald-700" />
                          WhatsApp
                        </a>
                      )}

                      {isConfirmed && (
                        <button
                          type="button"
                          onClick={() => handleCancelAppointment(appt.id)}
                          disabled={cancellingId === appt.id}
                          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 text-sm font-medium text-red-700 transition-colors hover:bg-red-50 active:scale-[0.99] disabled:opacity-50"
                        >
                          <XCircle className="h-4 w-4" />
                          {cancellingId === appt.id
                            ? "Cancelando..."
                            : "Cancelar cita"}
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* Bloqueo de horarios */}
      <section className="rounded-2xl border border-[#E4E4E7] bg-white p-5 shadow-xs sm:p-6">
        <div className="flex items-center gap-2">
          <Ban className="h-4 w-4 text-[#52525B]" />
          <h2 className="text-lg font-semibold text-[#09090B]">
            Bloquear horarios
          </h2>
        </div>
        <p className="mt-1 text-sm text-[#52525B]">
          Bloquea rangos de horas (ej. Almuerzo o Cerrado) para que no aparezcan
          disponibles al público.
        </p>

        <form onSubmit={handleAddBlock} className="mt-4 space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor="block_date"
                className="block text-xs font-medium text-[#52525B]"
              >
                Fecha
              </label>
              <input
                id="block_date"
                type="date"
                required
                value={blockDate}
                onChange={(e) => setBlockDate(e.target.value)}
                className="mt-1.5 block h-12 w-full rounded-xl border border-[#E4E4E7] bg-white px-3 text-sm text-[#09090B] focus:border-[#18181B] focus:outline-none focus:ring-1 focus:ring-[#18181B]"
              />
            </div>

            <div>
              <label
                htmlFor="block_start"
                className="block text-xs font-medium text-[#52525B]"
              >
                Desde
              </label>
              <select
                id="block_start"
                value={blockStart}
                onChange={(e) => setBlockStart(e.target.value)}
                className="mt-1.5 block h-12 w-full rounded-xl border border-[#E4E4E7] bg-white px-3 text-sm text-[#09090B] focus:border-[#18181B] focus:outline-none focus:ring-1 focus:ring-[#18181B]"
              >
                {timeOptions.map((t) => (
                  <option key={t} value={t}>
                    {formatTime12h(t)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="block_end"
                className="block text-xs font-medium text-[#52525B]"
              >
                Hasta
              </label>
              <select
                id="block_end"
                value={blockEnd}
                onChange={(e) => setBlockEnd(e.target.value)}
                className="mt-1.5 block h-12 w-full rounded-xl border border-[#E4E4E7] bg-white px-3 text-sm text-[#09090B] focus:border-[#18181B] focus:outline-none focus:ring-1 focus:ring-[#18181B]"
              >
                {timeOptions.map((t) => (
                  <option key={t} value={t}>
                    {formatTime12h(t)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="block_reason"
                className="block text-xs font-medium text-[#52525B]"
              >
                Motivo (opcional)
              </label>
              <input
                id="block_reason"
                type="text"
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
                placeholder="Ej. Almuerzo, Cerrado..."
                className="mt-1.5 block h-12 w-full rounded-xl border border-[#E4E4E7] bg-white px-3.5 text-sm text-[#09090B] placeholder:text-zinc-400 focus:border-[#18181B] focus:outline-none focus:ring-1 focus:ring-[#18181B]"
              />
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                disabled={savingBlock}
                style={{ backgroundColor: accentColor }}
                className="h-12 w-full rounded-xl px-4 text-sm font-medium text-white transition-opacity hover:opacity-90 active:scale-[0.99] disabled:opacity-50"
              >
                {savingBlock ? "Guardando..." : "Bloquear"}
              </button>
            </div>
          </div>
        </form>

        {blockError && (
          <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700">
            {blockError}
          </p>
        )}

        <div className="mt-6">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#52525B]">
            Bloqueos activos del {selectedDate}
          </h3>

          {loadingDay ? (
            <div className="mt-2.5 h-16 animate-pulse rounded-xl border border-[#E4E4E7] bg-[#FAFAFA]" />
          ) : dayData.blockedSlots.length === 0 ? (
            <div className="mt-2.5 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 text-center">
              <p className="text-sm text-[#52525B]">
                No hay horarios bloqueados para esta fecha.
              </p>
            </div>
          ) : (
            <ul className="mt-2.5 space-y-2.5">
              {dayData.blockedSlots.map((slot) => (
                <li
                  key={slot.id}
                  className="flex flex-col gap-3 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-[#09090B] tabular-nums">
                        {formatTime12h(slot.start_time)} –{" "}
                        {formatTime12h(slot.end_time)}
                      </p>
                      <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                        Bloqueada
                      </span>
                    </div>
                    {slot.reason && (
                      <p className="mt-1 text-xs text-[#52525B]">
                        {slot.reason}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDeleteBlock(slot.id)}
                    disabled={deletingBlockId === slot.id}
                    className="inline-flex h-12 items-center justify-center gap-1.5 rounded-xl border border-[#E4E4E7] bg-white px-4 text-sm font-medium text-[#09090B] transition-colors hover:bg-zinc-50 active:scale-[0.99] disabled:opacity-50"
                  >
                    <Trash2 className="h-4 w-4 text-[#52525B]" />
                    {deletingBlockId === slot.id ? "Eliminando..." : "Eliminar"}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
