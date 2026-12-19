import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { DataStore } from './store'
import type { Child, MedicalTest, StoredFile } from './types'

interface TorimDB extends DBSchema {
  children: { key: string; value: Child }
  tests: { key: string; value: MedicalTest; indexes: { byChild: string } }
  files: { key: string; value: StoredFile }
}

const DB_NAME = 'torim'
const DB_VERSION = 1

export class IdbStore implements DataStore {
  private db: Promise<IDBPDatabase<TorimDB>>

  constructor() {
    this.db = openDB<TorimDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        db.createObjectStore('children', { keyPath: 'id' })
        const tests = db.createObjectStore('tests', { keyPath: 'id' })
        tests.createIndex('byChild', 'childId')
        db.createObjectStore('files', { keyPath: 'id' })
      },
    })
    // Ask the browser not to evict our data under storage pressure.
    navigator.storage?.persist?.().catch(() => {})
  }

  async listChildren() {
    const all = await (await this.db).getAll('children')
    return all.sort((a, b) => a.order - b.order)
  }
  async saveChild(child: Child) {
    await (await this.db).put('children', child)
  }

  async listTests() {
    return (await this.db).getAll('tests')
  }
  async getTest(id: string) {
    return (await this.db).get('tests', id)
  }
  async saveTest(test: MedicalTest) {
    await (await this.db).put('tests', test)
  }
  async deleteTest(id: string) {
    await (await this.db).delete('tests', id)
  }

  async saveFile(file: StoredFile) {
    await (await this.db).put('files', file)
  }
  async getFile(id: string) {
    return (await this.db).get('files', id)
  }
}
