import { useCallback, useEffect, useState } from 'react'
import { IdbStore } from './idbStore'
import { newId, type DataStore } from './store'
import type { Child, MedicalTest } from './types'

export const store: DataStore = new IdbStore()

const DEFAULT_CHILDREN: Omit<Child, 'id'>[] = [
  { name: 'ילד/ה א׳', color: '#2563eb', order: 0 },
  { name: 'ילד/ה ב׳', color: '#db2777', order: 1 },
]

interface Loaded {
  kids: Child[]
  all: MedicalTest[]
}

async function loadAll(): Promise<Loaded> {
  let kids = await store.listChildren()
  if (kids.length === 0) {
    kids = DEFAULT_CHILDREN.map((c) => ({ ...c, id: newId() }))
    await Promise.all(kids.map((k) => store.saveChild(k)))
  }
  return { kids, all: await store.listTests() }
}

/** Loads everything into memory; the data set is small (one family). */
export function useData() {
  const [children, setChildren] = useState<Child[]>([])
  const [tests, setTests] = useState<MedicalTest[]>([])
  const [loaded, setLoaded] = useState(false)

  const apply = useCallback(({ kids, all }: Loaded) => {
    setChildren(kids)
    setTests(all)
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

  return { children, tests, loaded, saveTest, deleteTest, saveChild }
}
