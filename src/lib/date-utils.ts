import { START_DATE, END_DATE, TOTAL_DAYS, DEFAULT_TIMEZONE } from "./constants";

/**
 * Parses YYYY-MM-DD into year, month (0-indexed), and day without UTC offset shifts.
 */
export function parseDateParts(dateStr: string): { year: number; month: number; day: number } {
  const [y, m, d] = dateStr.split("-").map(Number);
  return { year: y, month: m - 1, day: d };
}

/**
 * Creates a UTC Date representing midnight for the given YYYY-MM-DD.
 * Ensures consistent day differences regardless of local system timezone.
 */
export function dateStringToMidnightUtc(dateStr: string): Date {
  const { year, month, day } = parseDateParts(dateStr);
  return new Date(Date.UTC(year, month, day, 0, 0, 0, 0));
}

/**
 * Formats a Date object as YYYY-MM-DD in UTC.
 */
export function dateToDateString(d: Date): string {
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Calculates day number (1 to 365) from a date string (YYYY-MM-DD).
 * Returns -1 if outside the 365-day range starting from startDate.
 */
export function getDayNumber(dateStr: string, startDate: string = START_DATE): number {
  const start = dateStringToMidnightUtc(startDate);
  const target = dateStringToMidnightUtc(dateStr);
  const diffTime = target.getTime() - start.getTime();
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
  const dayNum = diffDays + 1;

  if (dayNum < 1 || dayNum > TOTAL_DAYS) {
    return -1;
  }
  return dayNum;
}

/**
 * Returns date string (YYYY-MM-DD) for a given day number (1 to 365).
 */
export function getDateForDayNumber(dayNumber: number, startDate: string = START_DATE): string {
  if (dayNumber < 1 || dayNumber > TOTAL_DAYS) {
    throw new Error(`Day number must be between 1 and ${TOTAL_DAYS}`);
  }
  const start = dateStringToMidnightUtc(startDate);
  const target = new Date(start.getTime() + (dayNumber - 1) * 24 * 60 * 60 * 1000);
  return dateToDateString(target);
}

/**
 * Returns the 365th day's date string (YYYY-MM-DD) for a given start date.
 */
export function getEndDate(startDate: string = START_DATE): string {
  return getDateForDayNumber(TOTAL_DAYS, startDate);
}

/**
 * Generates all 365 date strings for the tracking period starting from startDate.
 */
export function getAllTrackingDates(startDate: string = START_DATE): string[] {
  const dates: string[] = [];
  for (let i = 1; i <= TOTAL_DAYS; i++) {
    dates.push(getDateForDayNumber(i, startDate));
  }
  return dates;
}

/**
 * Gets today's date string (YYYY-MM-DD) in the specified timezone (default 'Asia/Kolkata').
 * Does not rely on server local time.
 */
export function getTodayDateString(timezone: string = DEFAULT_TIMEZONE): string {
  try {
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    return formatter.format(new Date());
  } catch {
    // Fallback if timezone string is invalid
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: DEFAULT_TIMEZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    return formatter.format(new Date());
  }
}

/**
 * Formats a date string for display (e.g. "Saturday, Nov 28, 2026").
 */
export function formatDateDisplay(
  dateStr: string,
  options?: { weekday?: "short" | "long"; includeYear?: boolean }
): string {
  const { year, month, day } = parseDateParts(dateStr);
  const d = new Date(Date.UTC(year, month, day));
  const weekdayStyle = options?.weekday ?? "short";
  const includeYear = options?.includeYear ?? true;

  const weekdayStr = d.toLocaleDateString("en-US", { weekday: weekdayStyle, timeZone: "UTC" });
  const monthStr = d.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });

  if (includeYear) {
    return `${weekdayStr}, ${monthStr} ${day}, ${year}`;
  }
  return `${weekdayStr}, ${monthStr} ${day}`;
}

/**
 * Checks if a given date is in the future relative to the user's current timezone day.
 */
export function isFutureDate(dateStr: string, timezone: string = DEFAULT_TIMEZONE): boolean {
  const todayStr = getTodayDateString(timezone);
  return dateStr > todayStr;
}

/**
 * Checks if a given date has already ended relative to the user's current timezone day.
 */
export function isDateEnded(dateStr: string, timezone: string = DEFAULT_TIMEZONE): boolean {
  const todayStr = getTodayDateString(timezone);
  return dateStr < todayStr;
}
