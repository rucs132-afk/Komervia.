export interface TimeRange {
  start_time: string;
  end_time: string;
}

export interface StaffTimeRange extends TimeRange {
  staff_id?: string | null;
}

export interface AvailableSlot {
  start_time: string;
  end_time: string;
}

export interface StaffAvailableSlot extends AvailableSlot {
  /** Ordered list of active staff IDs free for this full slot (empty when business has 0 staff). */
  available_staff_ids: string[];
}

export interface GetAvailableSlotsParams {
  open_time: string;
  close_time: string;
  duration_minutes: number;
  selected_date: string; // YYYY-MM-DD
  confirmed_appointments: TimeRange[];
  blocked_slots: TimeRange[];
  /** Days of week open for business (0 = Sunday ... 6 = Saturday). Defaults to all days. */
  working_days?: number[];
  /** Minimum lead time in minutes for same-day bookings. Defaults to 15. */
  min_lead_minutes?: number;
  now?: Date;
}

export const SANTO_DOMINGO_TZ = "America/Santo_Domingo";
export const DEFAULT_MIN_LEAD_MINUTES = 15;

export function timeToMinutes(time: string): number {
  const [hoursStr = "0", minutesStr = "0"] = time.trim().split(":");
  const hours = Number.parseInt(hoursStr, 10);
  const minutes = Number.parseInt(minutesStr, 10);
  return hours * 60 + minutes;
}

export function minutesToTime(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function formatTime12h(time: string): string {
  const total = timeToMinutes(time);
  const hours24 = Math.floor(total / 60);
  const minutes = total % 60;
  const period = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${String(minutes).padStart(2, "0")} ${period}`;
}

/**
 * Returns the day of week (0 = Sunday ... 6 = Saturday) for a YYYY-MM-DD date.
 */
export function getDayOfWeek(dateStr: string): number {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0)).getUTCDay();
}

export function isWorkingDay(dateStr: string, workingDays?: number[]): boolean {
  if (!workingDays || workingDays.length === 0) return true;
  return workingDays.includes(getDayOfWeek(dateStr));
}

/**
 * Returns the current calendar date (YYYY-MM-DD) and minutes since midnight
 * in America/Santo_Domingo (UTC-4).
 */
export function getSantoDomingoNow(now: Date = new Date()): {
  date: string;
  minutes: number;
} {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: SANTO_DOMINGO_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const parts = formatter.formatToParts(now);
  const getPart = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "00";

  const year = getPart("year");
  const month = getPart("month");
  const day = getPart("day");
  const rawHour = Number.parseInt(getPart("hour"), 10);
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = Number.parseInt(getPart("minute"), 10);

  return {
    date: `${year}-${month}-${day}`,
    minutes: hour * 60 + minute,
  };
}

/**
 * Returns today (in America/Santo_Domingo) plus the next `daysAhead` dates
 * formatted as YYYY-MM-DD.
 */
export function getUpcomingDates(
  daysAhead: number = 14,
  now: Date = new Date()
): string[] {
  const { date: todayStr } = getSantoDomingoNow(now);
  const [year, month, day] = todayStr.split("-").map(Number);
  const baseUtc = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));

  const dates: string[] = [];
  for (let i = 0; i <= daysAhead; i++) {
    const d = new Date(baseUtc.getTime() + i * 24 * 60 * 60 * 1000);
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(d.getUTCDate()).padStart(2, "0");
    dates.push(`${y}-${m}-${dd}`);
  }
  return dates;
}

/**
 * Determines the default active workday in America/Santo_Domingo for the owner dashboard.
 * If today is a closed day or current time has passed close_time, jumps to the next working day.
 */
export function getNextWorkingDate({
  open_time,
  close_time,
  working_days,
  now = new Date(),
}: {
  open_time: string;
  close_time: string;
  working_days?: number[];
  now?: Date;
}): {
  date: string;
  todayDate: string;
  isNextWorkday: boolean;
} {
  const { date: todayDate, minutes: currentMinutesSD } = getSantoDomingoNow(now);
  const openMinutes = timeToMinutes(open_time);
  const closeMinutes = timeToMinutes(close_time);

  const todayIsOpen =
    isWorkingDay(todayDate, working_days) &&
    openMinutes < closeMinutes &&
    currentMinutesSD < closeMinutes;

  if (todayIsOpen) {
    return { date: todayDate, todayDate, isNextWorkday: false };
  }

  const upcoming = getUpcomingDates(14, now);
  for (let i = 1; i < upcoming.length; i++) {
    if (isWorkingDay(upcoming[i], working_days)) {
      return { date: upcoming[i], todayDate, isNextWorkday: true };
    }
  }

  return {
    date: upcoming[1] ?? todayDate,
    todayDate,
    isNextWorkday: true,
  };
}

function rangesOverlap(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number
): boolean {
  return aStart < bEnd && aEnd > bStart;
}

/**
 * Computes all available booking slots in 15-minute intervals from open_time
 * while (start_time + duration_minutes) <= close_time.
 * Discards past slots on today's date in America/Santo_Domingo with a minimum
 * 15-minute lead margin.
 */
export function getAvailableSlots({
  open_time,
  close_time,
  duration_minutes,
  selected_date,
  confirmed_appointments,
  blocked_slots,
  working_days,
  min_lead_minutes = DEFAULT_MIN_LEAD_MINUTES,
  now = new Date(),
}: GetAvailableSlotsParams): AvailableSlot[] {
  if (!Number.isFinite(duration_minutes) || duration_minutes <= 0) {
    return [];
  }

  if (!isWorkingDay(selected_date, working_days)) {
    return [];
  }

  const openMinutes = timeToMinutes(open_time);
  const closeMinutes = timeToMinutes(close_time);

  if (openMinutes >= closeMinutes || openMinutes + duration_minutes > closeMinutes) {
    return [];
  }

  const { date: todaySD, minutes: currentMinutesSD } = getSantoDomingoNow(now);

  // Past dates have no bookable slots.
  if (selected_date < todaySD) {
    return [];
  }

  const isToday = selected_date === todaySD;
  const earliestAllowedToday = currentMinutesSD + Math.max(0, min_lead_minutes);

  const busyRanges = [...confirmed_appointments, ...blocked_slots].map(
    (range) => ({
      start: timeToMinutes(range.start_time),
      end: timeToMinutes(range.end_time),
    })
  );

  const slots: AvailableSlot[] = [];

  for (
    let start = openMinutes;
    start + duration_minutes <= closeMinutes;
    start += 15
  ) {
    if (isToday && start < earliestAllowedToday) {
      continue;
    }

    const end = start + duration_minutes;
    const hasConflict = busyRanges.some((busy) =>
      rangesOverlap(start, end, busy.start, busy.end)
    );

    if (!hasConflict) {
      slots.push({
        start_time: minutesToTime(start),
        end_time: minutesToTime(end),
      });
    }
  }

  return slots;
}

/**
 * Finds the first date in `dates` (today .. +14 days) that is a working day
 * and has at least one available booking slot for the given service duration.
 */
export function findFirstAvailableDate({
  dates,
  open_time,
  close_time,
  duration_minutes,
  appointments_by_date,
  blocked_by_date,
  working_days,
  min_lead_minutes = DEFAULT_MIN_LEAD_MINUTES,
  now = new Date(),
}: {
  dates: string[];
  open_time: string;
  close_time: string;
  duration_minutes: number;
  appointments_by_date: Record<string, TimeRange[]>;
  blocked_by_date: Record<string, TimeRange[]>;
  working_days?: number[];
  min_lead_minutes?: number;
  now?: Date;
}): string | null {
  for (const dateStr of dates) {
    const slots = getAvailableSlots({
      open_time,
      close_time,
      duration_minutes,
      selected_date: dateStr,
      confirmed_appointments: appointments_by_date[dateStr] ?? [],
      blocked_slots: blocked_by_date[dateStr] ?? [],
      working_days,
      min_lead_minutes,
      now,
    });
    if (slots.length > 0) {
      return dateStr;
    }
  }
  return null;
}

function filterRangesForStaff(
  ranges: StaffTimeRange[],
  staffId: string
): TimeRange[] {
  return ranges.filter(
    (range) => range.staff_id == null || range.staff_id === staffId
  );
}

/**
 * Computes available 15-minute slots supporting 0, 1, or multiple active staff members:
 * - 0 active staff: single-business calendar (all appointments and blocked slots apply).
 * - 1 active staff or specific selected_staff_id: filters appointments & blocks to that staff
 *   member plus whole-shop blocks (staff_id == null).
 * - "any" with 2+ active staff: a slot is available if at least one active staff member is free,
 *   returning `available_staff_ids` in priority order for automatic assignment on confirmation.
 */
export function getAvailableSlotsForStaff({
  open_time,
  close_time,
  duration_minutes,
  selected_date,
  appointments,
  blocked_slots,
  active_staff_ids,
  selected_staff_id = "any",
  working_days,
  min_lead_minutes = DEFAULT_MIN_LEAD_MINUTES,
  now = new Date(),
}: {
  open_time: string;
  close_time: string;
  duration_minutes: number;
  selected_date: string;
  appointments: StaffTimeRange[];
  blocked_slots: StaffTimeRange[];
  active_staff_ids: string[];
  selected_staff_id?: string | "any" | null;
  working_days?: number[];
  min_lead_minutes?: number;
  now?: Date;
}): StaffAvailableSlot[] {
  // Single-calendar mode (no active staff registered)
  if (active_staff_ids.length === 0) {
    return getAvailableSlots({
      open_time,
      close_time,
      duration_minutes,
      selected_date,
      confirmed_appointments: appointments,
      blocked_slots,
      working_days,
      min_lead_minutes,
      now,
    }).map((slot) => ({
      ...slot,
      available_staff_ids: [],
    }));
  }

  // Specific staff member (or sole active staff member)
  const effectiveStaffId =
    active_staff_ids.length === 1
      ? active_staff_ids[0]
      : selected_staff_id && selected_staff_id !== "any"
        ? selected_staff_id
        : null;

  if (effectiveStaffId) {
    if (!active_staff_ids.includes(effectiveStaffId)) {
      return [];
    }
    return getAvailableSlots({
      open_time,
      close_time,
      duration_minutes,
      selected_date,
      confirmed_appointments: filterRangesForStaff(appointments, effectiveStaffId),
      blocked_slots: filterRangesForStaff(blocked_slots, effectiveStaffId),
      working_days,
      min_lead_minutes,
      now,
    }).map((slot) => ({
      ...slot,
      available_staff_ids: [effectiveStaffId],
    }));
  }

  // "any" with 2+ active staff: union of available slots across all active staff
  const slotMap = new Map<string, StaffAvailableSlot>();

  for (const staffId of active_staff_ids) {
    const staffSlots = getAvailableSlots({
      open_time,
      close_time,
      duration_minutes,
      selected_date,
      confirmed_appointments: filterRangesForStaff(appointments, staffId),
      blocked_slots: filterRangesForStaff(blocked_slots, staffId),
      working_days,
      min_lead_minutes,
      now,
    });

    for (const slot of staffSlots) {
      const existing = slotMap.get(slot.start_time);
      if (existing) {
        existing.available_staff_ids.push(staffId);
      } else {
        slotMap.set(slot.start_time, {
          start_time: slot.start_time,
          end_time: slot.end_time,
          available_staff_ids: [staffId],
        });
      }
    }
  }

  return Array.from(slotMap.values()).sort(
    (a, b) => timeToMinutes(a.start_time) - timeToMinutes(b.start_time)
  );
}

export function findFirstAvailableDateForStaff({
  dates,
  open_time,
  close_time,
  duration_minutes,
  appointments_by_date,
  blocked_by_date,
  active_staff_ids,
  selected_staff_id = "any",
  working_days,
  min_lead_minutes = DEFAULT_MIN_LEAD_MINUTES,
  now = new Date(),
}: {
  dates: string[];
  open_time: string;
  close_time: string;
  duration_minutes: number;
  appointments_by_date: Record<string, StaffTimeRange[]>;
  blocked_by_date: Record<string, StaffTimeRange[]>;
  active_staff_ids: string[];
  selected_staff_id?: string | "any" | null;
  working_days?: number[];
  min_lead_minutes?: number;
  now?: Date;
}): string | null {
  for (const dateStr of dates) {
    const slots = getAvailableSlotsForStaff({
      open_time,
      close_time,
      duration_minutes,
      selected_date: dateStr,
      appointments: appointments_by_date[dateStr] ?? [],
      blocked_slots: blocked_by_date[dateStr] ?? [],
      active_staff_ids,
      selected_staff_id,
      working_days,
      min_lead_minutes,
      now,
    });
    if (slots.length > 0) {
      return dateStr;
    }
  }
  return null;
}
