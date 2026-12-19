// Hebrew wording for a child's age. The arithmetic lives in childAge.ts.
import { ageOn, daysBetween, dueDate, type ChildBirth } from './childAge'
import { todayStr } from './dates'
import type { Child } from './types'

const plural = (n: number, one: string, two: string, many: string) =>
  n === 1 ? one : n === 2 ? two : `${n} ${many}`

const fmtYears = (n: number) => plural(n, 'שנה', 'שנתיים', 'שנים')
const fmtMonths = (n: number) => plural(n, 'חודש', 'חודשיים', 'חודשים')
const fmtWeeks = (n: number) => plural(n, 'שבוע', 'שבועיים', 'שבועות')
const fmtDays = (n: number) => plural(n, 'יום', 'יומיים', 'ימים')

/** Joins parts in Hebrew: "חודש ו-18 ימים", "שנה, 2 חודשים ויום". */
function joinParts(parts: string[]): string {
  if (parts.length === 0) return 'יום ראשון'
  if (parts.length === 1) return parts[0] === 'יום' ? 'יום אחד' : parts[0]
  const last = parts[parts.length - 1]
  return `${parts.slice(0, -1).join(', ')} ו${/^\d/.test(last) ? '-' : ''}${last}`
}

function weeksText(totalDays: number): string {
  const w = Math.floor(totalDays / 7)
  const d = totalDays % 7
  return joinParts([w ? fmtWeeks(w) : '', d ? fmtDays(d) : ''].filter(Boolean))
}

function calendarText(a: { years: number; months: number; days: number }): string {
  return joinParts(
    [a.years ? fmtYears(a.years) : '', a.months ? fmtMonths(a.months) : '', a.days ? fmtDays(a.days) : ''].filter(Boolean),
  )
}

export interface AgeText {
  /** "6 שבועות ו-6 ימים" */
  weeks: string
  /** "חודש ו-18 ימים" */
  calendar: string
  /** Preterm only: "שבוע 38+2" before the due date, age from the due date after it. */
  corrected?: string
}

export function childAgeText(child: Child, today: string = todayStr()): AgeText | undefined {
  if (!child.birthDate || daysBetween(child.birthDate, today) < 0) return undefined
  const birth: ChildBirth = {
    birthDate: child.birthDate,
    // No gestational age entered: treat as full term, so no corrected age.
    gestationalWeeks: child.gestationalWeeks ?? 40,
    gestationalDays: child.gestationalWeeks ? (child.gestationalDays ?? 0) : 0,
  }
  const age = ageOn(birth, today)
  const text: AgeText = { weeks: weeksText(age.daysSinceBirth), calendar: calendarText(age.calendar) }
  if (age.postmenstrual) {
    text.corrected = `שבוע ${age.postmenstrual.weeks}+${age.postmenstrual.days}`
  } else if (age.corrected) {
    const sinceDue = daysBetween(dueDate(birth), today)
    text.corrected = sinceDue === 0 ? 'היום תאריך הלידה המשוער' : `${weeksText(sinceDue)} · ${calendarText(age.corrected)}`
  }
  return text
}
