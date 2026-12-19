import { childAgeText, type AgeText } from '../data/age'
import type { Child } from '../data/types'

/** Shows each child's age. Twins with the same birth details share one line. */
export function AgeStrip({ kids }: { kids: Child[] }) {
  const groups = new Map<string, { names: string[]; age: AgeText }>()
  for (const c of kids) {
    const age = childAgeText(c)
    if (!age) continue
    const key = `${c.birthDate}|${c.gestationalWeeks ?? ''}|${c.gestationalDays ?? ''}`
    const g = groups.get(key)
    if (g) g.names.push(c.name)
    else groups.set(key, { names: [c.name], age })
  }
  if (groups.size === 0) return null
  return (
    <div className="ages">
      {[...groups.values()].map(({ names, age }) => (
        <div className="age" key={names.join()}>
          <div className="age-who">{names.join(' ו')}</div>
          <div>
            <span className="age-label">גיל</span> {age.weeks} <span className="muted">·</span> {age.calendar}
          </div>
          {age.corrected ? (
            <div>
              <span className="age-label">גיל מתוקן</span> {age.corrected}
            </div>
          ) : null}
        </div>
      ))}
    </div>
  )
}
