import { useCallback, useEffect, useState } from 'react'
import { IdbStore } from './idbStore'
import { newId, type DataStore } from './store'
import type { Child, MedicalTest, StoredFile } from './types'

export const store: DataStore = new IdbStore()

const DEFAULT_CHILDREN: Omit<Child, 'id'>[] = [
  { name: 'ילד/ה א׳', color: '#2563eb', order: 0 },
  { name: 'ילד/ה ב׳', color: '#db2777', order: 1 },
]

interface Loaded {
  kids: Child[]
  all: MedicalTest[]
  docs: StoredFile[]
  apiKey: string
}

export const API_KEY_SETTING = 'anthropicApiKey'


// Shared so two loads racing on first run (e.g. React StrictMode in dev) seed only once.
let seeding: Promise<Child[]> | undefined

async function loadAll(): Promise<Loaded> {
  let kids = await store.listChildren()
  if (kids.length === 0) {
    seeding ??= (async () => {
      const seeded = DEFAULT_CHILDREN.map((c) => ({ ...c, id: newId() }))
      await Promise.all(seeded.map((k) => store.saveChild(k)))
      return seeded
    })()
    kids = await seeding
  }
  const [all, docs, apiKey] = await Promise.all([store.listTests(), store.listFiles(), store.getSetting(API_KEY_SETTING)])
  return { kids, all, docs, apiKey: apiKey ?? '' }
}

/** Loads everything into memory; the data set is small (one family). */
export function useData() {
  const [children, setChildren] = useState<Child[]>([])
  const [tests, setTests] = useState<MedicalTest[]>([])
  const [files, setFiles] = useState<StoredFile[]>([])
  const [apiKey, setApiKeyState] = useState('')
  const [loaded, setLoaded] = useState(false)

  const apply = useCallback(({ kids, all, docs, apiKey }: Loaded) => {
    setChildren(kids)
    setTests(all)
    setFiles(docs)
    setApiKeyState(apiKey)
    setLoaded(true)
  }, [])
  const reload = useCallback(() => loadAll().then(apply), [apply])

  useEffect(() => {
    loadAll().then(apply)
  }, [apply])

  const saveTest = useCallback(
    async (t: MedicalTest) => {
      await store.saveTest({ ...t, updatedAt: new Date().toISOString() })
      await reload()
    },
    [reload],
  )
  const deleteTest = useCallback(
    async (id: string) => {
      await store.deleteTest(id)
      await reload()
    },
    [reload],
  )
  const saveChild = useCallback(
    async (c: Child) => {
      await store.saveChild(c)
      await reload()
    },
    [reload],
  )

  /** Saves an uploaded letter and the items extracted from it. */
  const saveDocument = useCallback(
    async (file: StoredFile, items: MedicalTest[]) => {
      await store.saveFile(file)
      for (const t of items) await store.saveTest(t)
      await reload()
    },
    [reload],
  )
  const setApiKey = useCallback(
    async (key: string) => {
      await store.setSetting(API_KEY_SETTING, key.trim() || undefined)
      await reload()
    },
    [reload],
  )

  return { children, tests, files, apiKey, loaded, saveTest, deleteTest, saveChild, saveDocument, setApiKey }
}
