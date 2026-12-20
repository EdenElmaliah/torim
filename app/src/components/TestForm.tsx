import { useState, type ReactNode } from 'react'
import type { Appointment, Child, MedicalTest, StoredFile, TestStatus } from '../data/types'
import { DOC_KIND_LABELS, STATUS_LABELS } from '../data/types'
import { DocViewer } from './DocViewer'
import { CopyAppointment } from './CopyAppointment'
import { newId } from '../data/store'

interface Props {
  initial?: MedicalTest
  kids: Child[]
  /** All tests, to name a possible duplicate. */
  tests: MedicalTest[]
  files: StoredFile[]
  defaultChildId?: string
  onSave: (t: MedicalTest) => void
  /** Saves another test without leaving this form (used to copy an appointment to the other child). */
  onSaveOther: (t: MedicalTest) => Promise<void>
  onDelete?: () => void
  onCancel: () => void
}

const EMPTY_APPT: Appointment = { date: '', time: '', place: '', address: '' }

export function TestForm({ initial, kids: children, tests, files, defaultChildId, onSave, onSaveOther, onDelete, onCancel }: Props) {
  const [t, setT] = useState<MedicalTest>(
    () =>
      initial ?? {
        id: newId(),
        childId: defaultChildId ?? children[0]?.id ?? '',
        name: '',
        status: 'to_schedule',
        source: 'manual',
        needsDetails: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
  )
  const [appt, setAppt] = useState<Appointment>(initial?.appointment ?? EMPTY_APPT)
  const [showAppt, setShowAppt] = useState(Boolean(initial?.appointment))
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [viewing, setViewing] = useState(false)
  const sourceFile = t.sourceFileId ? files.find((f) => f.id === t.sourceFileId) : undefined
  const dupOf = t.possibleDuplicateOf ? tests.find((x) => x.id === t.possibleDuplicateOf) : undefined

  const set = <K extends keyof MedicalTest>(k: K, v: MedicalTest[K]) => setT((p) => ({ ...p, [k]: v }))
  const setA = <K extends keyof Appointment>(k: K, v: Appointment[K]) => setAppt((p) => ({ ...p, [k]: v }))

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!t.name.trim()) return setError('צריך שם לבדיקה')
    if (showAppt && !appt.date) return setError('צריך תאריך לתור, או להסיר את התור')
    const appointment = showAppt ? clean(appt) : undefined
    let status: TestStatus = t.status
    // Keep status in step with the appointment unless the user marked it done.
    if (appointment && status === 'to_schedule') status = 'scheduled'
    if (!appointment && status === 'scheduled') status = 'to_schedule'
    onSave({ ...clean(t), name: t.name.trim(), status, appointment })
  }

  if (viewing && sourceFile) return <DocViewer file={sourceFile} quote={t.sourceQuote} onClose={() => setViewing(false)} />

  return (
    <form className="form" onSubmit={submit}>
      <header className="form-head">
        <button type="button" className="link" onClick={onCancel}>
          ביטול
        </button>
        <h1>{initial ? 'עריכת בדיקה' : 'בדיקה חדשה'}</h1>
        <button type="submit" className="primary small">
          שמירה
        </button>
      </header>

      {initial?.needsDetails ? (
        <div className="notice">
          חסרים פרטים חשובים. אפשר להשלים ולסמן שהכול בסדר.
          {initial.missingNotes?.length ? (
            <ul>
              {initial.missingNotes.map((n, i) => (
                <li key={i}>{n}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      {initial?.possibleDuplicateOf && t.possibleDuplicateOf ? (
        <div className="notice">
          ייתכן שזו אותה בדיקה כמו ״{dupOf?.name ?? 'בדיקה שנמחקה'}״ שכבר קיימת. אם כן, אפשר למחוק אחת מהן.
          <label className="check">
            <input type="checkbox" checked={false} onChange={() => set('possibleDuplicateOf', undefined)} />
            זו בדיקה נפרדת
          </label>
        </div>
      ) : null}

      {children.length > 1 ? (
        <Field label="עבור">
          <div className="segmented">
            {children.map((c) => (
              <button
                key={c.id}
                type="button"
                className={t.childId === c.id ? 'on' : ''}
                style={t.childId === c.id ? { background: c.color, borderColor: c.color } : undefined}
                onClick={() => set('childId', c.id)}
              >
                {c.name}
              </button>
            ))}
          </div>
        </Field>
      ) : null}

      <Field label="שם הבדיקה *">
        <input value={t.name} onChange={(e) => set('name', e.target.value)} placeholder="למשל: בדיקת דם, אקו לב" autoFocus={!initial} />
      </Field>
      <Field label="סיבה">
        <input value={t.reason ?? ''} onChange={(e) => set('reason', e.target.value)} />
      </Field>
      <Field label="מי הפנה">
        <input value={t.referredBy ?? ''} onChange={(e) => set('referredBy', e.target.value)} placeholder="רופא/ה או מוסד" />
      </Field>
      <div className="row">
        <Field label="תאריך הפניה">
          <input type="date" value={t.referralDate ?? ''} onChange={(e) => set('referralDate', e.target.value)} />
        </Field>
        <Field label="תוקף ההפניה">
          <input type="date" value={t.validUntil ?? ''} onChange={(e) => set('validUntil', e.target.value)} />
        </Field>
      </div>
      <div className="row">
        <Field label="מתי לבצע (כמו בהפניה)">
          <input value={t.targetDateText ?? ''} onChange={(e) => set('targetDateText', e.target.value)} placeholder="למשל: תוך 3 חודשים" />
        </Field>
        <Field label="תאריך יעד">
          <input type="date" value={t.targetDate ?? ''} onChange={(e) => set('targetDate', e.target.value)} />
        </Field>
      </div>
      <Field label="פרטים">
        <textarea rows={3} value={t.details ?? ''} onChange={(e) => set('details', e.target.value)} placeholder="למשל: ספירת דם, ברזל, פריטין" />
      </Field>

      <Field label="סטטוס">
        <div className="segmented">
          {(Object.keys(STATUS_LABELS) as TestStatus[]).map((s) => (
            <button key={s} type="button" className={t.status === s ? 'on' : ''} onClick={() => set('status', s)}>
              {STATUS_LABELS[s]}
            </button>
          ))}
        </div>
      </Field>

      <fieldset className="appt">
        <legend>תור</legend>
        {showAppt ? (
          <>
            <div className="row">
              <Field label="תאריך *">
                <input type="date" value={appt.date} onChange={(e) => setA('date', e.target.value)} />
              </Field>
              <Field label="שעה">
                <input type="time" value={appt.time ?? ''} onChange={(e) => setA('time', e.target.value)} />
              </Field>
            </div>
            <Field label="מקום">
              <input value={appt.place ?? ''} onChange={(e) => setA('place', e.target.value)} placeholder="למשל: מכון הלב, שניידר" />
            </Field>
            <Field label="כתובת">
              <input value={appt.address ?? ''} onChange={(e) => setA('address', e.target.value)} />
            </Field>
            <CopyAppointment test={t} appt={appt} kids={children} tests={tests} onSaveOther={onSaveOther} />
            <button type="button" className="link danger" onClick={() => setShowAppt(false)}>
              הסרת התור
            </button>
          </>
        ) : (
          <button type="button" className="secondary" onClick={() => setShowAppt(true)}>
            + הוספת פרטי תור
          </button>
        )}
      </fieldset>

      {t.sourceQuote ? (
        <Field label="מתוך המסמך">
          <blockquote>{t.sourceQuote}</blockquote>
        </Field>
      ) : null}
      {sourceFile ? (
        <button type="button" className="secondary" onClick={() => setViewing(true)}>
          הצגת המסמך המקורי ({DOC_KIND_LABELS[sourceFile.kind]})
        </button>
      ) : null}

      {initial?.needsDetails ? (
        <label className="check">
          <input type="checkbox" checked={!t.needsDetails} onChange={(e) => set('needsDetails', !e.target.checked)} />
          הפרטים הושלמו
        </label>
      ) : null}

      {error ? <div className="error">{error}</div> : null}

      <button type="submit" className="primary">
        שמירה
      </button>
      {onDelete && !confirmDelete ? (
        <button type="button" className="link danger center" onClick={() => setConfirmDelete(true)}>
          מחיקת הבדיקה
        </button>
      ) : null}
      {onDelete && confirmDelete ? (
        <div className="confirm">
          <span>למחוק את הבדיקה? אי אפשר לבטל.</span>
          <button type="button" className="danger-btn" onClick={onDelete}>
            מחיקה
          </button>
          <button type="button" className="link" onClick={() => setConfirmDelete(false)}>
            ביטול
          </button>
        </div>
      ) : null}
    </form>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  )
}

/** Drop empty optional strings so stored records stay tidy. */
function clean<T extends object>(o: T): T {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v !== undefined)) as T
}
