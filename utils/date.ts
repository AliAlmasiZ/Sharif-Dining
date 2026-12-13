/**
 * Calculates the start of the week (Saturday-based for Iranian calendar).
 * JS Date.getDay(): 0=Sunday, 1=Monday, ..., 5=Friday, 6=Saturday.
 */
export function startOfWeek(d: Date = new Date()): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = x.getDay();
  // Saturday is day 6, so offset is (6 + 1) % 7 = 0
  // Sunday is day 0, so offset is (0 + 1) % 7 = 1
  // Friday is day 5, so offset is (5 + 1) % 7 = 6
  const offset = (day + 1) % 7;
  x.setDate(x.getDate() - offset);
  x.setHours(0, 0, 0, 0);
  return x;
}

/**
 * Format a Date to YYYY-MM-DD format.
 */
export function formatDateIso(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Format date in Persian calendar (Jalali / Solar Hijri).
 */
export function formatPersian(d: Date, options: Intl.DateTimeFormatOptions = {}): string {
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian", options).format(d);
}

/**
 * Parse a server date-time string (e.g. "2026-12-14 08:00:00") and format as Persian date/time.
 */
export function formatPersianDateTime(raw?: string): string | null {
  if (!raw || !raw.trim()) return null;
  const normalized = raw.trim().replace(" ", "T");
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return null;
  return formatPersian(parsed, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

/**
 * Convert a Rial amount returned by the API into Toman (rounded, preserving sign cleanly).
 */
export function rialToToman(rial: number): number {
  if (Number.isNaN(rial)) return 0;
  const absToman = Math.round(Math.abs(rial) / 10);
  if (absToman === 0) return 0;
  return rial < 0 ? -absToman : absToman;
}

/**
 * Format number as Persian localized currency string.
 */
export function formatPersianMoney(n: number | string): string {
  const num = typeof n === "string" ? Number(n) : n;
  if (isNaN(num)) return "۰";
  return num.toLocaleString("fa-IR");
}

/**
 * Format signed money amount cleanly in Persian digits with explicit minus sign.
 */
export function formatSignedPersianMoney(n: number): string {
  if (isNaN(n)) return "۰";
  const formatted = Math.abs(n).toLocaleString("fa-IR");
  return n < 0 ? `-${formatted}` : formatted;
}

/**
 * Format any number into Persian digits with optional fraction digits.
 */
export function formatPersianNumber(n: number | string, maximumFractionDigits: number = 1): string {
  const num = typeof n === "string" ? Number(n) : n;
  if (isNaN(num)) return "۰";
  return num.toLocaleString("fa-IR", { maximumFractionDigits });
}

/**
 * Get days of the week starting from weekStart date (Saturday to Thursday = 6 days).
 */
export function getWeekDays(weekStart: Date, count: number = 6): Date[] {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    return d;
  });
}
