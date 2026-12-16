export interface TimeRange {
  start_time: string;
  end_time: string;
}

export interface AvailableSlot {
  start_time: string;
  end_time: string;
}

export interface GetAvailableSlotsParams {
  open_time: string;
  close_time: string;
  duration_minutes: number;
  selected_date: string; // YYYY-MM-DD
  confirmed_appointments: TimeRange[];
  blocked_slots: TimeRange[];
  now?: Date;
}

export const SANTO_DOMINGO_TZ = "America/Santo_Domingo";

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
 */
export function getAvailableSlots({
  open_time,
  close_time,
  duration_minutes,
  selected_date,
  confirmed_appointments,
  blocked_slots,
  now = new Date(),
}: GetAvailableSlotsParams): AvailableSlot[] {
  if (!Number.isFinite(duration_minutes) || duration_minutes <= 0) {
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
    if (isToday && start <= currentMinutesSD) {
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
