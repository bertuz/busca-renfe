import { RENFE_TIME_ZONE } from "./renfe/config";

/** Dates are plain "YYYY-MM-DD" strings to avoid time zone drift between server and browser. */
export type IsoDate = string;

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function isIsoDate(value: unknown): value is IsoDate {
  if (typeof value !== "string" || !ISO_DATE_PATTERN.test(value)) return false;
  return toUtcDate(value).toISOString().startsWith(value);
}

function toUtcDate(date: IsoDate): Date {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function fromUtcDate(date: Date): IsoDate {
  return date.toISOString().slice(0, 10);
}

export function todayInSpain(now = new Date()): IsoDate {
  return new Intl.DateTimeFormat("en-CA", { timeZone: RENFE_TIME_ZONE }).format(now);
}

export function addDays(date: IsoDate, days: number): IsoDate {
  const result = toUtcDate(date);
  result.setUTCDate(result.getUTCDate() + days);
  return fromUtcDate(result);
}

export function addMonths(date: IsoDate, months: number): IsoDate {
  const result = toUtcDate(date);
  result.setUTCMonth(result.getUTCMonth() + months);
  return fromUtcDate(result);
}

export function startOfMonth(date: IsoDate): IsoDate {
  return `${date.slice(0, 7)}-01`;
}

export function endOfMonth(date: IsoDate): IsoDate {
  return addDays(addMonths(startOfMonth(date), 1), -1);
}

/** Monday-based weekday: 0 = Monday, 6 = Sunday. */
export function weekdayIndex(date: IsoDate): number {
  return (toUtcDate(date).getUTCDay() + 6) % 7;
}

export function daysBetween(from: IsoDate, to: IsoDate): number {
  return Math.round((toUtcDate(to).getTime() - toUtcDate(from).getTime()) / 86_400_000);
}

export function nextWeekday(from: IsoDate, weekday: number): IsoDate {
  const offset = (weekday - weekdayIndex(from) + 7) % 7;
  return addDays(from, offset);
}

/** Format that the legacy Renfe web expects: "dd/mm/yyyy". */
export function toSpanishSlashDate(date: IsoDate): string {
  const [year, month, day] = date.split("-");
  return `${day}/${month}/${year}`;
}

export function formatDate(date: IsoDate, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("es-ES", { timeZone: "UTC", ...options }).format(toUtcDate(date));
}

export function monthGrid(month: IsoDate): (IsoDate | null)[] {
  const first = startOfMonth(month);
  const daysInMonth = daysBetween(first, endOfMonth(first)) + 1;
  const leadingBlanks: null[] = Array.from({ length: weekdayIndex(first) }, () => null);
  const days = Array.from({ length: daysInMonth }, (_, index) => addDays(first, index));
  return [...leadingBlanks, ...days];
}
