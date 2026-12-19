import { useState } from 'react'
import { useData } from './data/useData'
import { Timeline } from './components/Timeline'
import { TestForm } from './components/TestForm'
import { Settings } from './components/Settings'
import { AgeStrip } from './components/AgeStrip'

type Screen = { kind: 'home' } | { kind: 'edit'; id?: string } | { kind: 'settings' }

export default function App() {
  const { children, tests, loaded, saveTest, deleteTest, saveChild } = useData()
  const [screen, setScreen] = useState<Screen>({ kind: 'home' })
  const [filter, setFilter] = useState<string>('all')
  const home = () => setScreen({ kind: 'home' })

  if (!loaded) return null

  if (screen.kind === 'edit') {
    const initial = screen.id ? tests.find((t) => t.id === screen.id) : undefined
    return (
      <TestForm
        key={screen.id ?? 'new'}
        initial={initial}
        kids={children}
        defaultChildId={filter !== 'all' ? filter : undefined}
        onCancel={home}
        onSave={async (t) => {
          await saveTest(t)
          home()
        }}
        onDelete={
          initial
            ? async () => {
                await deleteTest(initial.id)
                home()
              }
            : undefined
        }
      />
    )
  }

  if (screen.kind === 'settings') {
    return <Settings kids={children} onSaveChild={saveChild} onClose={home} />
  }

  const visible = filter === 'all' ? tests : tests.filter((t) => t.childId === filter)

  return (
    <div className="app">
      <header className="top">
        <h1>תורים</h1>
        <button className="icon" aria-label="הגדרות" onClick={() => setScreen({ kind: 'settings' })}>
          ⚙︎
        </button>
      </header>
      {children.length > 1 ? (
        <nav className="segmented filter">
          <button className={filter === 'all' ? 'on' : ''} onClick={() => setFilter('all')}>
            כולם
          </button>
          {children.map((c) => (
            <button
              key={c.id}
              className={filter === c.id ? 'on' : ''}
              style={filter === c.id ? { background: c.color, borderColor: c.color } : undefined}
              onClick={() => setFilter(c.id)}
            >
              {c.name}
            </button>
          ))}
        </nav>
      ) : null}
      <AgeStrip kids={filter === 'all' ? children : children.filter((c) => c.id === filter)} />
      <main>
        <Timeline tests={visible} kids={children} onOpen={(id) => setScreen({ kind: 'edit', id })} />
      </main>
      <button className="fab" onClick={() => setScreen({ kind: 'edit' })}>
        + הוספה
      </button>
    </div>
  )
}
