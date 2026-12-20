import { useState } from 'react'
import type { Appointment, Child, MedicalTest } from '../data/types'
import { newId } from '../data/store'
import { formatDate } from '../data/dates'

interface Props {
  /** The test being edited, with its current (unsaved) values. */
  test: MedicalTest
  appt: Appointment
  kids: Child[]
  tests: MedicalTest[]
  onSaveOther: (t: MedicalTest) => Promise<void>
}

const NEW = 'new'

/** Twins often have the same appointment: copy this one to the other child's matching test. */
export function CopyAppointment({ test, appt, kids, tests, onSaveOther }: Props) {
  const others = kids.filter((c) => c.id !== test.childId)
  const [open, setOpen] = useState(false)
  const [childId, setChildId] = useState(others[0]?.id ?? '')
  const [target, setTarget] = useState('')
  const [done, setDone] = useState('')
  const [busy, setBusy] = useState(false)

  if (others.length === 0) return null
  const child = others.find((c) => c.id === childId) ?? others[0]
  // Open tests of the other child; ones without an appointment first, best name match on top.
  const candidates = tests
    .filter((x) => x.childId === child.id && x.status !== 'done')
    .sort((a, b) => score(b, test.name) - score(a, test.name) || Number(Boolean(a.appointment)) - Number(Boolean(b.appointment)))

  function start() {
    setDone('')
    setTarget(candidates[0] && score(candidates[0], test.name) > 0 ? candidates[0].id : NEW)
    setOpen(true)
  }

  async function copy() {
    if (!appt.date || busy) return
    setBusy(true)
    const appointment = clean(appt)
    const now = new Date().toISOString()
    const existing = candidates.find((x) => x.id === target)
    const next: MedicalTest = existing
      ? { ...existing, appointment, status: 'scheduled' }
      : {
          ...test,
          name: test.name.trim(),
          id: newId(),
          childId: child.id,
          appointment,
          status: 'scheduled',
          source: 'manual',
          sourceFileId: undefined,
          sourceQuote: undefined,
          possibleDuplicateOf: undefined,
          createdAt: now,
          updatedAt: now,
        }
    await onSaveOther(next)
    setBusy(false)
    setOpen(false)
    setDone(existing ? `התור הועתק ל״${existing.name}״ של ${child.name}.` : `נוספה ל${child.name} בדיקה ״${next.name}״ עם התור.`)
  }

  if (!appt.date) return null

  if (!open) {
    return (
      <>
        <button type="button" className="secondary" onClick={start}>
          העתקת התור ל{others.length === 1 ? child.name : 'ילד/ה אחר/ת'}
        </button>
        {done ? <p className="hint">{done}</p> : null}
      </>
    )
  }

  return (
    <div className="copy-appt">
      <b>
        להעתיק את התור ({formatDate(appt.date)}
        {appt.time ? ` ${appt.time}` : ''}) ל{child.name}
      </b>
      {others.length > 1 ? (
        <div className="segmented">
          {others.map((c) => (
            <button key={c.id} type="button" className={c.id === child.id ? 'on' : ''} onClick={() => setChildId(c.id)}>
              {c.name}
            </button>
          ))}
        </div>
      ) : null}
      <span className="hint">לאיזו בדיקה של {child.name}?</span>
      {candidates.map((x) => (
        <label key={x.id} className="check">
          <input type="radio" name="copy-target" checked={target === x.id} onChange={() => setTarget(x.id)} />
          <span>
            {x.name}
            {x.appointment ? <span className="muted"> · יש כבר תור ב-{formatDate(x.appointment.date)}, יוחלף</span> : null}
          </span>
        </label>
      ))}
      <label className="check">
        <input type="radio" name="copy-target" checked={target === NEW} onChange={() => setTarget(NEW)} />
        <span>בדיקה חדשה: ״{test.name || 'ללא שם'}״</span>
      </label>
      <div className="row">
        <button type="button" className="primary" onClick={copy} disabled={busy || (target === NEW && !test.name.trim())}>
          העתקה
        </button>
        <button type="button" className="link" onClick={() => setOpen(false)}>
          ביטול
        </button>
      </div>
    </div>
  )
}

/** Rough name similarity: shared words, ignoring punctuation. */
function score(t: MedicalTest, name: string): number {
  const words = (s: string) => new Set(s.replace(/["'״׳().,-]/g, ' ').split(/\s+/).filter((w) => w.length > 1))
  const a = words(t.name)
  let n = 0
  for (const w of words(name)) if ([...a].some((x) => x.includes(w) || w.includes(x))) n++
  return n
}

function clean(a: Appointment): Appointment {
  return {
    date: a.date,
    time: a.time || undefined,
    place: a.place || undefined,
    address: a.address || undefined,
  }
}
