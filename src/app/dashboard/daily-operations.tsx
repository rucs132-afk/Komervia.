"use client";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Ban,
  Calendar,
  MessageCircle,
  RefreshCw,
  Trash2,
  User,
  XCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cleanPhoneForWhatsApp } from "@/lib/countries";
import { formatTime12h, minutesToTime, timeToMinutes } from "@/lib/slots";
import type { StaffMemberItem } from "./staff-manager";

export interface DashboardAppointment {
  id: string;
  service_id: string;
  staff_id: string | null;
  client_name: string;
  client_phone: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  status: string;
}

export interface DashboardBlockedSlot {
  id: string;
  staff_id: string | null;
  block_date: string;
  start_time: string;
  end_time: string;
  reason: string | null;
}

interface DailyOperationsProps {
  barbershopId: string;
  barbershopName: string;
  barbershopSlug: string;
  defaultDialCode: string;
  accentColor: string;
  openTime: string;
  closeTime: string;
  todayDate: string;
  initialDate: string;
  defaultIsNextWorkday: boolean;
  initialAppointments: DashboardAppointment[];
  initialBlockedSlots: DashboardBlockedSlot[];
  serviceNamesById: Record<string, string>;
  staffMembers: StaffMemberItem[];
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

function formatAppointmentDateEs(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dateObj = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return dateObj.toLocaleDateString("es-DO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
}

export function DailyOperations({
  barbershopId,
  barbershopName,
  barbershopSlug,
  defaultDialCode,
  accentColor,
  openTime,
  closeTime,
  todayDate,
  initialDate,
  defaultIsNextWorkday,
  initialAppointments,
  initialBlockedSlots,
  serviceNamesById,
  staffMembers,
}: DailyOperationsProps) {
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [staffFilter, setStaffFilter] = useState<string>("all");
  const [dayData, setDayData] = useState<{
    date: string;
    refreshKey: number;
    appointments: DashboardAppointment[];
    blockedSlots: DashboardBlockedSlot[];
    error: string | null;
  }>({
    date: initialDate,
    refreshKey: 0,
    appointments: initialAppointments,
    blockedSlots: initialBlockedSlots,
    error: null,
  });
  const [refreshKey, setRefreshKey] = useState(0);
  const [manualRefreshing, setManualRefreshing] = useState(false);
  const requestSeqRef = useRef(0);

  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const staffNamesById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const member of staffMembers) {
      map[member.id] = member.name;
    }
    return map;
  }, [staffMembers]);

  const timeOptions = useMemo(
    () => buildQuarterHourOptions(openTime, closeTime),
    [openTime, closeTime]
  );
  const [blockDate, setBlockDate] = useState(initialDate);
  const [blockStaffId, setBlockStaffId] = useState<string>("all");
  const [blockStart, setBlockStart] = useState(timeOptions[0] ?? "12:00");
  const [blockEnd, setBlockEnd] = useState(
    timeOptions[Math.min(4, timeOptions.length - 1)] ?? "13:00"
  );
  const [blockReason, setBlockReason] = useState("");
  const [savingBlock, setSavingBlock] = useState(false);
  const [deletingBlockId, setDeletingBlockId] = useState<string | null>(null);
  const [blockError, setBlockError] = useState<string | null>(null);

  const fetchAppointments = useCallback(
    async ({
      silent = false,
      targetDate = selectedDate,
      targetRefreshKey = refreshKey,
    }: {
      silent?: boolean;
      targetDate?: string;
      targetRefreshKey?: number;
    } = {}) => {
      const seq = ++requestSeqRef.current;

      const supabase = createClient();
      const [appointmentsRes, blockedRes] = await Promise.all([
        supabase
          .from("appointments")
          .select(
            "id, service_id, staff_id, client_name, client_phone, appointment_date, start_time, end_time, status"
          )
          .eq("barbershop_id", barbershopId)
          .eq("appointment_date", targetDate)
          .order("start_time", { ascending: true }),
        supabase
          .from("blocked_slots")
          .select("id, staff_id, block_date, start_time, end_time, reason")
          .eq("barbershop_id", barbershopId)
          .eq("block_date", targetDate)
          .order("start_time", { ascending: true }),
      ]);

      if (seq !== requestSeqRef.current) {
        return;
      }

      if (appointmentsRes.error || blockedRes.error) {
        if (!silent) {
          setDayData({
            date: targetDate,
            refreshKey: targetRefreshKey,
            appointments: [],
            blockedSlots: [],
            error: "No se pudo cargar la agenda de esa fecha.",
          });
        }
      } else {
        setDayData({
          date: targetDate,
          refreshKey: targetRefreshKey,
          appointments: (appointmentsRes.data ?? []) as DashboardAppointment[],
          blockedSlots: (blockedRes.data ?? []) as DashboardBlockedSlot[],
          error: null,
        });
      }
    },
    [barbershopId, selectedDate, refreshKey]
  );

  async function handleManualRefresh() {
    setManualRefreshing(true);
    await fetchAppointments({ silent: false });
    setManualRefreshing(false);
  }

  // Real-time instant updates via Supabase Realtime + 10s silent fallback + focus/visibility sync
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`agenda-${barbershopId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "appointments",
          filter: `barbershop_id=eq.${barbershopId}`,
        },
        () => {
          void fetchAppointments({ silent: true });
        }
      )
      .subscribe();

    const intervalId = window.setInterval(() => {
      void fetchAppointments({ silent: true });
    }, 10_000);

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        void fetchAppointments({ silent: true });
      }
    }

    function handleFocus() {
      void fetchAppointments({ silent: true });
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleFocus);

    return () => {
      void supabase.removeChannel(channel);
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleFocus);
    };
  }, [barbershopId, fetchAppointments]);

  const loadingDay =
    dayData.date !== selectedDate || dayData.refreshKey !== refreshKey;

  function handleDateChange(nextDate: string) {
    if (!nextDate) return;
    setSelectedDate(nextDate);
    setBlockDate(nextDate);
    setActionError(null);
    setBlockError(null);
    void fetchAppointments({
      silent: false,
      targetDate: nextDate,
      targetRefreshKey: refreshKey,
    });
  }

  function buildCancellationWhatsAppUrl(
    appt: DashboardAppointment
  ): string | null {
    const waPhone = cleanPhoneForWhatsApp(appt.client_phone, defaultDialCode);
    if (!waPhone) return null;

    const formattedDate = formatAppointmentDateEs(appt.appointment_date);
    const formattedTime = formatTime12h(appt.start_time);
    const message = `Hola ${appt.client_name}, te escribimos de ${barbershopName}. Tu cita del ${formattedDate} a las ${formattedTime} ha sido cancelada. Puedes elegir otro horario disponible aquí: https://www.komervia.lat/${barbershopSlug}`;
    return `https://wa.me/${waPhone}?text=${encodeURIComponent(message)}`;
  }

  async function handleCancelAppointment(appt: DashboardAppointment) {
    setCancellingId(appt.id);
    setActionError(null);

    const supabase = createClient();
    const { error } = await supabase
      .from("appointments")
      .update({ status: "cancelled" })
      .eq("id", appt.id)
      .eq("barbershop_id", barbershopId);

    if (error) {
      setActionError(error.message);
      setCancellingId(null);
      return;
    }

    setDayData((prev) => ({
      ...prev,
      appointments: prev.appointments.map((item) =>
        item.id === appt.id ? { ...item, status: "cancelled" } : item
      ),
    }));
    setCancellingId(null);

    const cancelUrl = buildCancellationWhatsAppUrl(appt);
    if (cancelUrl) {
      window.open(cancelUrl, "_blank", "noopener,noreferrer");
    }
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
      staff_id: blockStaffId === "all" ? null : blockStaffId,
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
    const nextKey = refreshKey + 1;
    setRefreshKey(nextKey);
    void fetchAppointments({
      silent: true,
      targetDate: blockDate,
      targetRefreshKey: nextKey,
    });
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

  const visibleAppointments = useMemo(() => {
    if (staffFilter === "all" || staffMembers.length === 0) {
      return dayData.appointments;
    }
    return dayData.appointments.filter((appt) => appt.staff_id === staffFilter);
  }, [dayData.appointments, staffFilter, staffMembers.length]);

  const visibleBlockedSlots = useMemo(() => {
    if (staffFilter === "all" || staffMembers.length === 0) {
      return dayData.blockedSlots;
    }
    return dayData.blockedSlots.filter(
      (slot) => slot.staff_id === null || slot.staff_id === staffFilter
    );
  }, [dayData.blockedSlots, staffFilter, staffMembers.length]);

  return (
    <div className="space-y-6">
      {/* Agenda de citas */}
      <section className="rounded-2xl border border-[#E4E4E7] bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Calendar className="h-4 w-4 text-[#52525B]" />
              <h2 className="text-lg font-semibold text-[#09090B]">
                Agenda de citas
              </h2>
              <span
                title="Sincronización automática cada 20 segundos"
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800"
              >
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                En vivo
              </span>
              {defaultIsNextWorkday && selectedDate === initialDate && (
                <span className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-xs font-medium text-zinc-600">
                  Próxima jornada
                </span>
              )}
              <button
                type="button"
                onClick={() => void handleManualRefresh()}
                disabled={manualRefreshing}
                aria-label="Actualizar agenda"
                title="Actualizar ahora"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:bg-zinc-50 hover:text-zinc-950 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${manualRefreshing ? "animate-spin" : ""}`}
                />
              </button>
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

        {staffMembers.length > 0 && (
          <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setStaffFilter("all")}
              style={
                staffFilter === "all"
                  ? { backgroundColor: accentColor, borderColor: accentColor }
                  : undefined
              }
              className={`h-10 shrink-0 rounded-xl border px-3.5 text-xs font-medium transition-colors ${
                staffFilter === "all"
                  ? "text-white"
                  : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300"
              }`}
            >
              Todos
            </button>
            {staffMembers.map((member) => {
              const isSelected = staffFilter === member.id;
              return (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => setStaffFilter(member.id)}
                  style={
                    isSelected
                      ? {
                          backgroundColor: accentColor,
                          borderColor: accentColor,
                        }
                      : undefined
                  }
                  className={`h-10 shrink-0 rounded-xl border px-3.5 text-xs font-medium transition-colors ${
                    isSelected
                      ? "text-white"
                      : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300"
                  }`}
                >
                  {member.name}
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-5">
          {loadingDay ? (
            <div className="space-y-2.5">
              <div className="h-24 animate-pulse rounded-xl border border-[#E4E4E7] bg-[#FAFAFA]" />
              <div className="h-24 animate-pulse rounded-xl border border-[#E4E4E7] bg-[#FAFAFA]" />
            </div>
          ) : visibleAppointments.length === 0 ? (
            <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-5 text-center">
              <p className="text-sm font-medium text-[#09090B]">
                Sin citas para esta fecha
              </p>
              <p className="mt-1 text-xs text-[#52525B]">
                {staffFilter !== "all"
                  ? "Este profesional no tiene citas registradas este día."
                  : "Comparte tu enlace público para empezar a recibir reservas."}
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {visibleAppointments.map((appt) => {
                const isConfirmed = appt.status === "confirmed";
                const serviceName =
                  serviceNamesById[appt.service_id] ?? "Servicio";
                const assignedStaffName = appt.staff_id
                  ? staffNamesById[appt.staff_id]
                  : null;
                const waPhone = cleanPhoneForWhatsApp(
                  appt.client_phone,
                  defaultDialCode
                );
                const staffText = assignedStaffName
                  ? ` con ${assignedStaffName}`
                  : "";
                const reminderMessage = `Hola ${appt.client_name}, te recordamos tu cita hoy en ${barbershopName} a las ${formatTime12h(appt.start_time)}${staffText}. ¡Te esperamos! Si necesitas reprogramar, avísanos con tiempo.`;
                const reminderWaUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(reminderMessage)}`;
                const cancelWaUrl = buildCancellationWhatsAppUrl(appt);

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
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#52525B]">
                      <span className="tabular-nums">
                        Tel: {appt.client_phone}
                      </span>
                      {assignedStaffName && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-white px-2 py-0.5 text-xs font-medium text-zinc-700">
                          <User className="h-3 w-3 text-zinc-500" />
                          {assignedStaffName}
                        </span>
                      )}
                    </div>

                    <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {isConfirmed && waPhone && (
                        <a
                          href={reminderWaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-[#E4E4E7] bg-white px-4 text-sm font-medium text-[#09090B] transition-colors hover:bg-zinc-50 active:scale-[0.99]"
                        >
                          <MessageCircle className="h-4 w-4 text-emerald-700" />
                          Recordar
                        </a>
                      )}

                      {isConfirmed && (
                        <button
                          type="button"
                          onClick={() => handleCancelAppointment(appt)}
                          disabled={cancellingId === appt.id}
                          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 text-sm font-medium text-red-700 transition-colors hover:bg-red-50 active:scale-[0.99] disabled:opacity-50"
                        >
                          <XCircle className="h-4 w-4" />
                          {cancellingId === appt.id
                            ? "Cancelando..."
                            : "Cancelar cita"}
                        </button>
                      )}

                      {!isConfirmed && cancelWaUrl && (
                        <a
                          href={cancelWaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 text-sm font-medium text-emerald-800 transition-colors hover:bg-emerald-100 active:scale-[0.99] sm:col-span-2"
                        >
                          <MessageCircle className="h-4 w-4 text-emerald-700" />
                          Avisar por WhatsApp
                        </a>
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

          {staffMembers.length > 0 && (
            <div>
              <label
                htmlFor="block_staff"
                className="block text-xs font-medium text-[#52525B]"
              >
                Aplica a
              </label>
              <select
                id="block_staff"
                value={blockStaffId}
                onChange={(e) => setBlockStaffId(e.target.value)}
                className="mt-1.5 block h-12 w-full rounded-xl border border-[#E4E4E7] bg-white px-3.5 text-sm text-[#09090B] focus:border-[#18181B] focus:outline-none focus:ring-1 focus:ring-[#18181B]"
              >
                <option value="all">Todo el local</option>
                {staffMembers.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                    {member.role ? ` (${member.role})` : ""}
                  </option>
                ))}
              </select>
            </div>
          )}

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
          ) : visibleBlockedSlots.length === 0 ? (
            <div className="mt-2.5 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 text-center">
              <p className="text-sm text-[#52525B]">
                No hay horarios bloqueados para esta fecha.
              </p>
            </div>
          ) : (
            <ul className="mt-2.5 space-y-2.5">
              {visibleBlockedSlots.map((slot) => (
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
                      {staffMembers.length > 0 && (
                        <span className="inline-flex items-center rounded-full border border-zinc-200 bg-white px-2.5 py-0.5 text-xs font-medium text-zinc-600">
                          {slot.staff_id
                            ? (staffNamesById[slot.staff_id] ?? "Profesional")
                            : "Todo el local"}
                        </span>
                      )}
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
