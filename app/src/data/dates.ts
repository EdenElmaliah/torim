/** Dates are stored as local YYYY-MM-DD strings to avoid time-zone drift. */

export function todayStr(): string {
  const d = new Date()
  return toDateStr(d)
}

export function toDateStr(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

function parse(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

const dayFmt = new Intl.DateTimeFormat('he-IL', { day: 'numeric', month: 'numeric', year: '2-digit' })
const weekdayFmt = new Intl.DateTimeFormat('he-IL', { weekday: 'short' })
const monthFmt = new Intl.DateTimeFormat('he-IL', { month: 'long', year: 'numeric' })

export function formatDate(s?: string): string {
  return s ? dayFmt.format(parse(s)) : ''
}
export function formatWeekday(s: string): string {
  return weekdayFmt.format(parse(s))
}
export function monthKey(s: string): string {
  return s.slice(0, 7)
}
export function formatMonth(key: string): string {
  return monthFmt.format(parse(`${key}-01`))
}
export function daysUntil(s: string): number {
  return Math.round((parse(s).getTime() - parse(todayStr()).getTime()) / 86_400_000)
}
