import type { Child, MedicalTest } from '../data/types'
import { STATUS_LABELS } from '../data/types'
import { daysUntil, formatDate, formatWeekday } from '../data/dates'

interface Props {
  test: MedicalTest
  child?: Child
  showChild: boolean
  /** Show month and year under the day (used outside month groups). */
  fullDate?: boolean
  onOpen: () => void
}

export function TestCard({ test, child, showChild, fullDate, onOpen }: Props) {
  const appt = test.appointment
  return (
    <button className={`card status-${test.status}`} onClick={onOpen}>
      {appt ? (
        <div className="card-date">
          <span className="card-day">{Number(appt.date.slice(8, 10))}</span>
          <span className="card-weekday">{fullDate ? formatDate(appt.date) : formatWeekday(appt.date)}</span>
        </div>
      ) : null}
      <div className="card-body">
        <div className="card-title">
          {showChild && child ? (
            <span className="chip" style={{ background: child.color }}>
              {child.name}
            </span>
          ) : null}
          <span>{test.name}</span>
        </div>
        {appt ? (
          <div className="card-line">
            {appt.time ? <b>{appt.time}</b> : null}
            {appt.time && appt.place ? ' · ' : null}
            {appt.place}
          </div>
        ) : (
          <TargetLine test={test} />
        )}
        <div className="card-tags">
          {test.status === 'done' ? <span className="tag tag-done">{STATUS_LABELS.done}</span> : null}
          {test.needsDetails ? <span className="tag tag-missing">חסרים פרטים</span> : null}
          {test.possibleDuplicateOf ? <span className="tag tag-warn">ייתכן כפילות</span> : null}
          <ValidityTag test={test} />
        </div>
      </div>
    </button>
  )
}

function TargetLine({ test }: { test: MedicalTest }) {
  if (test.targetDate) {
    const d = daysUntil(test.targetDate)
    const late = d < 0 && test.status !== 'done'
    return (
      <div className={`card-line${late ? ' late' : ''}`}>
        יעד: {formatDate(test.targetDate)}
        {test.targetDateText ? ` (${test.targetDateText})` : ''}
        {late ? ' · עבר המועד' : ''}
      </div>
    )
  }
  if (test.targetDateText) return <div className="card-line">יעד: {test.targetDateText}</div>
  return <div className="card-line muted">אין מועד יעד</div>
}

function ValidityTag({ test }: { test: MedicalTest }) {
  if (!test.validUntil || test.status === 'done' || test.appointment) return null
  const d = daysUntil(test.validUntil)
  if (d < 0) return <span className="tag tag-late">ההפניה פגה</span>
  if (d <= 30) return <span className="tag tag-warn">ההפניה בתוקף עד {formatDate(test.validUntil)}</span>
  return null
}
