import { useState } from 'react'
import { useData } from './data/useData'
import { Timeline } from './components/Timeline'
import { TestForm } from './components/TestForm'
import { Settings } from './components/Settings'
import { AgeStrip } from './components/AgeStrip'
import { Upload } from './components/Upload'

type Screen = { kind: 'home' } | { kind: 'edit'; id?: string } | { kind: 'settings' } | { kind: 'upload' }

export default function App() {
  const { children, tests, files, apiKey, loaded, saveTest, deleteTest, saveChild, saveDocument, setApiKey } = useData()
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
        tests={tests}
        files={files}
        defaultChildId={filter !== 'all' ? filter : undefined}
        onCancel={home}
        onSave={async (t) => {
          await saveTest(t)
          home()
        }}
        onSaveOther={saveTest}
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
    return <Settings kids={children} onSaveChild={saveChild} apiKey={apiKey} onSaveApiKey={setApiKey} onClose={home} />
  }

  if (screen.kind === 'upload') {
    return (
      <Upload
        kids={children}
        tests={tests}
        files={files}
        apiKey={apiKey}
        defaultChildId={filter !== 'all' ? filter : undefined}
        onSave={saveDocument}
        onOpenSettings={() => setScreen({ kind: 'settings' })}
        onClose={home}
      />
    )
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
      <div className="fab-row">
        <button className="fab" onClick={() => setScreen({ kind: 'upload' })}>
          העלאת מכתב
        </button>
        <button className="fab fab-secondary" onClick={() => setScreen({ kind: 'edit' })}>
          + ידני
        </button>
      </div>
    </div>
  )
}
