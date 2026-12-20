import { useRef, useState } from 'react'
import type { Child, MedicalTest, StoredFile } from '../data/types'
import { DOC_KIND_LABELS } from '../data/types'
import { formatDate } from '../data/dates'
import type { DocTypeChoice } from '../extraction/extract'
import { DocViewer, useObjectUrl } from './DocViewer'
import type { UploadResult } from '../extraction/upload'

interface Props {
  kids: Child[]
  tests: MedicalTest[]
  files: StoredFile[]
  apiKey: string
  defaultChildId?: string
  onSave: (file: StoredFile, items: MedicalTest[]) => Promise<void>
  onOpenSettings: () => void
  onClose: () => void
}

const DOC_TYPES: { value: DocTypeChoice; label: string }[] = [
  { value: 'auto', label: 'זיהוי אוטומטי' },
  { value: 'referral', label: 'מכתב הפניה' },
  { value: 'discharge', label: 'מכתב שחרור' },
]

export function Upload({ kids, tests, files, apiKey, defaultChildId, onSave, onOpenSettings, onClose }: Props) {
  const [childId, setChildId] = useState(defaultChildId ?? kids[0]?.id ?? '')
  const [docType, setDocType] = useState<DocTypeChoice>('auto')
  const [pages, setPages] = useState<File[]>([])
  const [manualDate, setManualDate] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<UploadResult | null>(null)
  const [viewing, setViewing] = useState<StoredFile | null>(null)
  const input = useRef<HTMLInputElement>(null)

  const child = kids.find((c) => c.id === childId)
  const existingDischarge = files.find((f) => f.childId === childId && f.kind === 'discharge')

  function addFiles(list: FileList | null) {
    if (!list?.length) return
    // Copy now: the input is cleared right after, which empties the live FileList.
    const picked = Array.from(list)
    setPages((p) => [...p, ...picked])
    setError('')
  }
  const move = (i: number, d: -1 | 1) =>
    setPages((p) => {
      const n = [...p]
      ;[n[i], n[i + d]] = [n[i + d], n[i]]
      return n
    })

  async function send() {
    if (!child || pages.length === 0 || busy) return
    setBusy(true)
    setError('')
    // The SDK and schema are loaded only when a letter is sent, to keep app start fast.
    let mod: typeof import('../extraction/upload') | undefined
    try {
      mod = await import('../extraction/upload')
      const r = await mod.runUpload({
        apiKey,
        child,
        otherChildren: kids.filter((c) => c.id !== child.id),
        pages,
        docType,
        manualDate: manualDate || undefined,
        existing: tests,
      })
      await onSave(r.file, r.items)
      setResult(r)
    } catch (e) {
      console.error(e)
      setError(mod ? mod.uploadErrorMessage(e) : 'משהו השתבש. אפשר לנסות שוב.')
    } finally {
      setBusy(false)
    }
  }

  if (viewing) return <DocViewer file={viewing} onClose={() => setViewing(null)} />
  if (result) return <Done result={result} onOpenFile={() => setViewing(result.file)} onClose={onClose} />

  return (
    <div className="form">
      <header className="form-head">
        <button type="button" className="link" onClick={onClose} disabled={busy}>
          ביטול
        </button>
        <h1>העלאת מכתב</h1>
        <span />
      </header>

      {!apiKey ? (
        <div className="notice">
          כדי לקרוא מכתבים צריך מפתח API של Claude.{' '}
          <button type="button" className="link inline" onClick={onOpenSettings}>
            להגדרות
          </button>
        </div>
      ) : null}

      {kids.length > 1 ? (
        <div className="field">
          <span>עבור</span>
          <div className="segmented">
            {kids.map((c) => (
              <button
                key={c.id}
                type="button"
                className={childId === c.id ? 'on' : ''}
                style={childId === c.id ? { background: c.color, borderColor: c.color } : undefined}
                onClick={() => setChildId(c.id)}
                disabled={busy}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="field">
        <span>סוג המסמך</span>
        <div className="segmented">
          {DOC_TYPES.map((t) => (
            <button key={t.value} type="button" className={docType === t.value ? 'on' : ''} onClick={() => setDocType(t.value)} disabled={busy}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {docType === 'discharge' && existingDischarge ? (
        <div className="notice">
          כבר הועלה מכתב שחרור עבור {child?.name} ב-{formatDate(existingDischarge.uploadedAt.slice(0, 10))}.{' '}
          <button type="button" className="link inline" onClick={() => setViewing(existingDischarge)}>
            הצגה
          </button>
          <br />
          אפשר להמשיך, למשל כדי להוסיף חלק שלא צולם. פריטים שכבר קיימים יסומנו כ״ייתכן כפילות״.
        </div>
      ) : null}

      <div className="field">
        <span>צילומים של המכתב</span>
        <p className="hint">אפשר לצלם רק את החלקים הרלוונטיים, למשל ההמלצות והביקורות. כמה תמונות נשלחות יחד כמכתב אחד, לפי הסדר.</p>
        {pages.length > 0 ? (
          <ol className="pages">
            {pages.map((f, i) => (
              <PageThumb
                key={`${f.name}-${f.lastModified}-${i}`}
                file={f}
                index={i}
                count={pages.length}
                disabled={busy}
                onMove={(d) => move(i, d)}
                onRemove={() => setPages((p) => p.filter((_, j) => j !== i))}
              />
            ))}
          </ol>
        ) : null}
        <input
          ref={input}
          type="file"
          accept="image/*,application/pdf"
          multiple
          hidden
          onChange={(e) => {
            addFiles(e.target.files)
            e.target.value = ''
          }}
        />
        <button type="button" className="secondary" onClick={() => input.current?.click()} disabled={busy}>
          {pages.length ? '+ עוד תמונה' : '+ צילום או בחירת תמונות'}
        </button>
      </div>

      <label className="field">
        <span>תאריך המכתב (רק אם לא מופיע בצילומים)</span>
        <input type="date" value={manualDate} onChange={(e) => setManualDate(e.target.value)} disabled={busy} />
      </label>
      <p className="hint">משמש לחישוב מועדים כמו ״בעוד 3 חודשים״.</p>

      {error ? <div className="error">{error}</div> : null}

      <button type="button" className="primary" onClick={send} disabled={!apiKey || !child || pages.length === 0 || busy}>
        {busy ? 'קורא את המכתב…' : 'שליחה וחילוץ'}
      </button>
      {busy ? <p className="hint center">זה יכול לקחת עד דקה או שתיים. כדאי להשאיר את המסך פתוח.</p> : null}
      <p className="hint center">התמונות נשמרות במכשיר ונשלחות רק ל-Claude לצורך הקריאה.</p>
    </div>
  )
}

function PageThumb({
  file,
  index,
  count,
  disabled,
  onMove,
  onRemove,
}: {
  file: File
  index: number
  count: number
  disabled: boolean
  onMove: (d: -1 | 1) => void
  onRemove: () => void
}) {
  const url = useObjectUrl(file.type.startsWith('image/') ? file : undefined)
  return (
    <li className="page">
      {url ? <img src={url} alt={`עמוד ${index + 1}`} /> : <div className="page-pdf">PDF</div>}
      <div className="page-bar">
        <span>{index + 1}</span>
        {index > 0 ? (
          <button type="button" aria-label="להזיז קדימה" onClick={() => onMove(-1)} disabled={disabled}>
            →
          </button>
        ) : null}
        {index < count - 1 ? (
          <button type="button" aria-label="להזיז אחורה" onClick={() => onMove(1)} disabled={disabled}>
            ←
          </button>
        ) : null}
        <button type="button" aria-label="הסרה" onClick={onRemove} disabled={disabled}>
          ✕
        </button>
      </div>
    </li>
  )
}

function Done({ result, onOpenFile, onClose }: { result: UploadResult; onOpenFile: () => void; onClose: () => void }) {
  const { file, items, warnings } = result
  const missing = items.filter((t) => t.needsDetails).length
  const dups = items.filter((t) => t.possibleDuplicateOf).length
  return (
    <div className="form">
      <header className="form-head">
        <span />
        <h1>{DOC_KIND_LABELS[file.kind]} נשמר</h1>
        <button className="primary small" onClick={onClose}>
          סיום
        </button>
      </header>
      <p>
        נוספו <b>{items.length}</b> פריטים לציר הזמן.
        {missing ? ` ל-${missing} מהם חסרים פרטים.` : ''}
        {dups ? ` ${dups} נראים כמו בדיקות שכבר קיימות, וסומנו.` : ''}
      </p>
      {warnings.length ? (
        <div className="notice">
          {warnings.map((w, i) => (
            <div key={i}>{w}</div>
          ))}
        </div>
      ) : null}
      <ul className="result-list">
        {items.map((t) => (
          <li key={t.id}>
            <b>{t.name}</b>
            {t.targetDateText ? <span className="muted"> · {t.targetDateText}</span> : null}
            {t.needsDetails ? <span className="tag tag-missing">חסרים פרטים</span> : null}
            {t.possibleDuplicateOf ? <span className="tag tag-warn">ייתכן כפילות</span> : null}
          </li>
        ))}
      </ul>
      <p className="hint">הכול ניתן לעריכה מציר הזמן.</p>
      <button type="button" className="secondary" onClick={onOpenFile}>
        הצגת המסמך
      </button>
    </div>
  )
}
