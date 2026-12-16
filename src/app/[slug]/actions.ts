"use server";

import { createClient } from "@/lib/supabase/server";
import { getAvailableSlots, getUpcomingDates } from "@/lib/slots";

export interface CreateAppointmentInput {
  barbershopId: string;
  serviceId: string;
  appointmentDate: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  clientName: string;
  clientPhone: string;
}

export interface CreatedAppointmentSummary {
  id: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  client_name: string;
  client_phone: string;
  status: string;
}

export type CreateAppointmentResult =
  | { ok: true; appointment: CreatedAppointmentSummary }
  | { ok: false; error: string; conflict?: boolean };

export async function createAppointmentAction(
  input: CreateAppointmentInput
): Promise<CreateAppointmentResult> {
  const clientName = input.clientName.trim();
  const clientPhone = input.clientPhone.trim();

  if (!clientName || !clientPhone) {
    return {
      ok: false,
      error: "Por favor completa tu nombre y tu número de teléfono/WhatsApp.",
    };
  }

  const allowedDates = getUpcomingDates(14);
  if (!allowedDates.includes(input.appointmentDate)) {
    return {
      ok: false,
      error: "La fecha seleccionada no es válida.",
    };
  }

  const supabase = await createClient();

  // Fetch barbershop, active service, and that day's busy blocks in parallel.
  const [barbershopRes, serviceRes, appointmentsRes, blockedRes] =
    await Promise.all([
      supabase
        .from("barbershops")
        .select("id, open_time, close_time")
        .eq("id", input.barbershopId)
        .maybeSingle(),
      supabase
        .from("services")
        .select("id, duration_minutes, active")
        .eq("id", input.serviceId)
        .eq("barbershop_id", input.barbershopId)
        .eq("active", true)
        .maybeSingle(),
      supabase
        .from("appointments")
        .select("start_time, end_time")
        .eq("barbershop_id", input.barbershopId)
        .eq("appointment_date", input.appointmentDate)
        .eq("status", "confirmed"),
      supabase
        .from("blocked_slots")
        .select("start_time, end_time")
        .eq("barbershop_id", input.barbershopId)
        .eq("block_date", input.appointmentDate),
    ]);

  if (barbershopRes.error || !barbershopRes.data) {
    return { ok: false, error: "No se encontró la barbería." };
  }

  if (serviceRes.error || !serviceRes.data) {
    return { ok: false, error: "El servicio seleccionado ya no está disponible." };
  }

  if (appointmentsRes.error || blockedRes.error) {
    return {
      ok: false,
      error: "No se pudo verificar la disponibilidad. Intenta de nuevo.",
    };
  }

  const availableSlots = getAvailableSlots({
    open_time: barbershopRes.data.open_time ?? "09:00",
    close_time: barbershopRes.data.close_time ?? "20:00",
    duration_minutes: serviceRes.data.duration_minutes,
    selected_date: input.appointmentDate,
    confirmed_appointments: appointmentsRes.data ?? [],
    blocked_slots: blockedRes.data ?? [],
  });

  const matchedSlot = availableSlots.find(
    (slot) => slot.start_time === input.startTime
  );

  if (!matchedSlot) {
    return {
      ok: false,
      conflict: true,
      error:
        "Ese horario acaba de ser reservado o ya no está disponible. Por favor elige otro.",
    };
  }

  const { data: inserted, error: insertError } = await supabase
    .from("appointments")
    .insert({
      barbershop_id: input.barbershopId,
      service_id: input.serviceId,
      client_name: clientName,
      client_phone: clientPhone,
      appointment_date: input.appointmentDate,
      start_time: matchedSlot.start_time,
      end_time: matchedSlot.end_time,
      status: "confirmed",
    })
    .select(
      "id, appointment_date, start_time, end_time, client_name, client_phone, status"
    )
    .single();

  if (insertError || !inserted) {
    return {
      ok: false,
      error: insertError?.message ?? "No se pudo guardar la reserva.",
    };
  }

  return {
    ok: true,
    appointment: inserted as CreatedAppointmentSummary,
  };
}
