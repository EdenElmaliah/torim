import { useState } from 'react'
import type { Child } from '../data/types'

interface Props {
  kids: Child[]
  onSaveChild: (c: Child) => void
  apiKey: string
  onSaveApiKey: (key: string) => void
  onClose: () => void
}

type Draft = { name: string; birthDate: string; gestationalWeeks: string; gestationalDays: string }

const toDraft = (c: Child): Draft => ({
  name: c.name,
  birthDate: c.birthDate ?? '',
  gestationalWeeks: c.gestationalWeeks?.toString() ?? '',
  gestationalDays: c.gestationalDays?.toString() ?? '',
})

function num(s: string, max: number): number | undefined {
  const n = parseInt(s, 10)
  return Number.isFinite(n) && n >= 0 && n <= max ? n : undefined
}

export function Settings({ kids: children, onSaveChild, apiKey, onSaveApiKey, onClose }: Props) {
  const [key, setKey] = useState(apiKey)
  const [drafts, setDrafts] = useState<Record<string, Draft>>(() =>
    Object.fromEntries(children.map((c) => [c.id, toDraft(c)])),
  )
  const set = (id: string, k: keyof Draft, v: string) => setDrafts((p) => ({ ...p, [id]: { ...p[id], [k]: v } }))

  function save() {
    for (const c of children) {
      const d = drafts[c.id]
      const next: Child = {
        ...c,
        name: d.name.trim() || c.name,
        birthDate: d.birthDate || undefined,
        gestationalWeeks: num(d.gestationalWeeks, 45),
        gestationalDays: num(d.gestationalDays, 6),
      }
      if (JSON.stringify(next) !== JSON.stringify(c)) onSaveChild(next)
    }
    if (key.trim() !== apiKey) onSaveApiKey(key)
    onClose()
  }

  const first = children[0]
  return (
    <div className="form">
      <header className="form-head">
        <span />
        <h1>הגדרות</h1>
        <button className="primary small" onClick={save}>
          סיום
        </button>
      </header>
      {children.map((c) => {
        const d = drafts[c.id]
        return (
          <section key={c.id} className="kid">
            <h2>
              <i className="dot" style={{ background: c.color }} /> {d.name || c.name}
            </h2>
            <label className="field">
              <span>שם</span>
              <input value={d.name} onChange={(e) => set(c.id, 'name', e.target.value)} />
            </label>
            <label className="field">
              <span>תאריך לידה</span>
              <input type="date" value={d.birthDate} onChange={(e) => set(c.id, 'birthDate', e.target.value)} />
            </label>
            <div className="field">
              <span>שבוע לידה (להשאיר ריק אם נולד/ה במועד)</span>
              <div className="ga">
                <input inputMode="numeric" aria-label="שבועות" placeholder="שבועות" value={d.gestationalWeeks} onChange={(e) => set(c.id, 'gestationalWeeks', e.target.value)} />
                <b>+</b>
                <input inputMode="numeric" aria-label="ימים" placeholder="ימים" value={d.gestationalDays} onChange={(e) => set(c.id, 'gestationalDays', e.target.value)} />
              </div>
            </div>
            {c.id !== first.id ? (
              <button
                type="button"
                className="link"
                onClick={() =>
                  setDrafts((p) => ({
                    ...p,
                    [c.id]: { ...p[c.id], birthDate: p[first.id].birthDate, gestationalWeeks: p[first.id].gestationalWeeks, gestationalDays: p[first.id].gestationalDays },
                  }))
                }
              >
                להעתיק את פרטי הלידה של {drafts[first.id].name || first.name}
              </button>
            ) : null}
          </section>
        )
      })}
      <section className="kid">
        <h2>קריאת מכתבים</h2>
        <label className="field">
          <span>מפתח API של Claude</span>
          <input
            type="password"
            dir="ltr"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder="sk-ant-..."
            value={key}
            onChange={(e) => setKey(e.target.value)}
          />
        </label>
        <p className="hint">
          נשמר רק במכשיר הזה. משמש רק לשליחת מכתבים ל-Claude כדי לחלץ מהם בדיקות. יוצרים מפתח ב-console.anthropic.com.
        </p>
      </section>
      <p className="muted">כל המידע נשמר רק במכשיר הזה.</p>
    </div>
  )
}
