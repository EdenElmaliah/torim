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
  listFiles(): Promise<StoredFile[]>

  /** Small key/value settings kept on the device (e.g. the API key). */
  getSetting(key: string): Promise<string | undefined>
  setSetting(key: string, value: string | undefined): Promise<void>
}

export function newId(): Id {
  return crypto.randomUUID()
}
