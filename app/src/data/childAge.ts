// Age calculations for a child, including corrected age for preterm babies.
// Pure functions, no dependencies. Dates are ISO "YYYY-MM-DD", treated as UTC days.
//
// Terms:
// - gestational age at birth: weeks+days of pregnancy at birth, e.g. 31+3.
// - postmenstrual age (PMA, "שבוע מתוקן"): gestational age at birth + time since birth.
//   Used until term, e.g. 38+2.
// - due date: the day PMA reaches 40+0.
// - corrected age ("גיל מתוקן"): time since the due date. Used after term.

export type ChildBirth = {
  birthDate: string; // YYYY-MM-DD
  gestationalWeeks: number; // 31
  gestationalDays: number; // 3
};

const DAY = 86_400_000;
const TERM_DAYS = 40 * 7;

export function toUtc(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}
export function toIso(d: Date): string {
  return d.toISOString().slice(0, 10);
}
export function addDays(iso: string, days: number): string {
  return toIso(new Date(toUtc(iso).getTime() + days * DAY));
}
export function daysBetween(fromIso: string, toIsoDate: string): number {
  return Math.round((toUtc(toIsoDate).getTime() - toUtc(fromIso).getTime()) / DAY);
}

// Adds whole months, clamping to the end of the month (31 Jan + 1 month = 28/29 Feb).
export function addMonths(iso: string, months: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const target = new Date(Date.UTC(y, m - 1 + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, lastDay));
  return toIso(target);
}

export type Unit = "days" | "weeks" | "months" | "years";
export function addOffset(iso: string, amount: number, unit: Unit): string {
  if (unit === "days") return addDays(iso, amount);
  if (unit === "weeks") return addDays(iso, amount * 7);
  return addMonths(iso, unit === "months" ? amount : amount * 12);
}

export function gestationalDaysAtBirth(c: ChildBirth): number {
  return c.gestationalWeeks * 7 + c.gestationalDays;
}
export function isPreterm(c: ChildBirth): boolean {
  return gestationalDaysAtBirth(c) < 37 * 7;
}
export function dueDate(c: ChildBirth): string {
  return addDays(c.birthDate, TERM_DAYS - gestationalDaysAtBirth(c));
}

// Calendar age from `from` to `to`: years, months, days ("3 חודשים ו-5 ימים").
export function calendarAge(from: string, to: string): { years: number; months: number; days: number } {
  if (daysBetween(from, to) < 0) return { years: 0, months: 0, days: 0 };
  let months = 0;
  while (daysBetween(addMonths(from, months + 1), to) >= 0) months++;
  const days = daysBetween(addMonths(from, months), to);
  return { years: Math.floor(months / 12), months: months % 12, days };
}

export type AgeInfo = {
  daysSinceBirth: number;
  weeks: { weeks: number; days: number }; // chronological, in weeks
  calendar: { years: number; months: number; days: number }; // chronological
  postmenstrual: { weeks: number; days: number } | null; // only before term (preterm babies)
  corrected: { years: number; months: number; days: number } | null; // only after the due date, preterm babies
};

export function ageOn(c: ChildBirth, today: string): AgeInfo {
  const daysSinceBirth = daysBetween(c.birthDate, today);
  const pmaDays = gestationalDaysAtBirth(c) + daysSinceBirth;
  const preterm = isPreterm(c);
  return {
    daysSinceBirth,
    weeks: { weeks: Math.floor(daysSinceBirth / 7), days: daysSinceBirth % 7 },
    calendar: calendarAge(c.birthDate, today),
    postmenstrual: preterm && pmaDays < TERM_DAYS ? { weeks: Math.floor(pmaDays / 7), days: pmaDays % 7 } : null,
    corrected: preterm && pmaDays >= TERM_DAYS ? calendarAge(dueDate(c), today) : null,
  };
}

// The date a child reaches an age.
// basis "chronological": from birth. "corrected": from the due date.
// "postmenstrual": amount is a PMA week (e.g. 36 = "שבוע 36 מתוקן"); unit must be weeks.
export type AgeBasis = "chronological" | "corrected" | "postmenstrual";
export function dateAtAge(c: ChildBirth, amount: number, unit: Unit, basis: AgeBasis): string | null {
  if (basis === "postmenstrual") {
    if (unit !== "weeks") return null;
    return addDays(c.birthDate, amount * 7 - gestationalDaysAtBirth(c));
  }
  const anchor = basis === "corrected" && isPreterm(c) ? dueDate(c) : c.birthDate;
  return addOffset(anchor, amount, unit);
}
