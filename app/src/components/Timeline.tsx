import { useState } from 'react'
import type { Child, MedicalTest } from '../data/types'
import { formatMonth, monthKey, todayStr } from '../data/dates'
import { TestCard } from './TestCard'

interface Props {
  tests: MedicalTest[]
  kids: Child[]
  onOpen: (id: string) => void
}

const byTarget = (a: MedicalTest, b: MedicalTest) =>
  // Items with no target date go last, then oldest first.
  (a.targetDate ?? '9999').localeCompare(b.targetDate ?? '9999') || a.createdAt.localeCompare(b.createdAt)

const byAppt = (a: MedicalTest, b: MedicalTest) =>
  `${a.appointment!.date} ${a.appointment!.time ?? ''}`.localeCompare(`${b.appointment!.date} ${b.appointment!.time ?? ''}`)

function groupByMonth(list: MedicalTest[]) {
  const groups = new Map<string, MedicalTest[]>()
  for (const t of list) {
    const k = monthKey(t.appointment!.date)
    groups.set(k, [...(groups.get(k) ?? []), t])
  }
  return [...groups.entries()]
}

export function Timeline({ tests, kids: children, onOpen }: Props) {
  const [showPast, setShowPast] = useState(false)
  const today = todayStr()
  const childById = new Map(children.map((c) => [c.id, c]))
  const showChild = children.length > 1

  const noAppt = tests.filter((t) => !t.appointment && t.status !== 'done').sort(byTarget)
  const upcoming = tests.filter((t) => t.appointment && t.appointment.date >= today).sort(byAppt)
  const past = [
    ...tests.filter((t) => t.appointment && t.appointment.date < today),
    ...tests.filter((t) => !t.appointment && t.status === 'done'),
  ].sort((a, b) => (b.appointment?.date ?? b.updatedAt).localeCompare(a.appointment?.date ?? a.updatedAt))

  const card = (t: MedicalTest, fullDate = false) => (
    <TestCard
      key={t.id}
      test={t}
      child={childById.get(t.childId)}
      showChild={showChild}
      fullDate={fullDate}
      onOpen={() => onOpen(t.id)}
    />
  )

  if (tests.length === 0) {
    return (
      <div className="empty">
        <p>עדיין אין בדיקות או תורים.</p>
        <p>אפשר להעלות מכתב הפניה או שחרור, או להוסיף בדיקה ידנית.</p>
      </div>
    )
  }

  return (
    <div className="timeline">
      {noAppt.length > 0 ? (
        <section className="no-appt">
          <h2>
            עדיין ללא תור <span className="count">{noAppt.length}</span>
          </h2>
          {noAppt.map((t) => card(t))}
        </section>
      ) : null}

      {groupByMonth(upcoming).map(([key, list]) => (
        <section key={key} className="month">
          <h2>{formatMonth(key)}</h2>
          {list.map((t) => card(t))}
        </section>
      ))}

      {upcoming.length === 0 && noAppt.length === 0 ? <p className="empty">אין תורים קרובים.</p> : null}

      {past.length > 0 ? (
        <section className="past">
          <button className="link" onClick={() => setShowPast((v) => !v)}>
            {showPast ? 'הסתרת' : 'הצגת'} תורים שעברו ובדיקות שבוצעו ({past.length})
          </button>
          {showPast ? past.map((t) => card(t, true)) : null}
        </section>
      ) : null}
    </div>
  )
}
