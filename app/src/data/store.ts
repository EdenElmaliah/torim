import type { Child, Id, MedicalTest, StoredFile } from './types'

/**
 * All storage goes through this interface so the IndexedDB implementation
 * can later be swapped (e.g. for one with cloud sync) without touching the UI.
 */
export interface DataStore {
  listChildren(): Promise<Child[]>
  saveChild(child: Child): Promise<void>

  listTests(): Promise<MedicalTest[]>
  getTest(id: Id): Promise<MedicalTest | undefined>
  saveTest(test: MedicalTest): Promise<void>
  deleteTest(id: Id): Promise<void>

  saveFile(file: StoredFile): Promise<void>
  getFile(id: Id): Promise<StoredFile | undefined>
}

export function newId(): Id {
  return crypto.randomUUID()
}
