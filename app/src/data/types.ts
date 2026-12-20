export type Id = string

export interface Child {
  id: Id
  name: string
  /** Accent colour used for the child's chip in the timeline. */
  color: string
  order: number
  /** YYYY-MM-DD */
  birthDate?: string
  /** Gestational age at birth (same shape as ChildBirth in childAge.ts). Empty means full term. */
  gestationalWeeks?: number
  gestationalDays?: number
}

export type TestStatus = 'to_schedule' | 'scheduled' | 'done'

export interface Appointment {
  /** YYYY-MM-DD */
  date: string
  /** HH:MM, optional */
  time?: string
  place?: string
  address?: string
}

/** A test, follow-up visit or referral. Only `name` is required. */
export interface MedicalTest {
  id: Id
  childId: Id
  name: string
  reason?: string
  referredBy?: string
  /** YYYY-MM-DD */
  referralDate?: string
  /** YYYY-MM-DD */
  validUntil?: string
  /** Raw wording, e.g. "תוך 3 חודשים" */
  targetDateText?: string
  /** YYYY-MM-DD, computed or entered */
  targetDate?: string
  details?: string
  status: TestStatus
  source: 'document' | 'manual'
  sourceFileId?: Id
  sourceQuote?: string
  needsDetails: boolean
  /** What extraction found missing or unclear, in Hebrew. */
  missingNotes?: string[]
  /** Set when an item from a document looks like an existing test. Flag only, never merged. */
  possibleDuplicateOf?: Id
  appointment?: Appointment
  createdAt: string
  updatedAt: string
}

export type DocKind = 'referral' | 'discharge' | 'unknown'

export interface FilePage {
  name: string
  mimeType: string
  /** The original file as picked on the device, unchanged. */
  blob: Blob
}

/**
 * An uploaded referral or discharge letter. One letter can be several photos
 * (or one PDF); the originals are kept in `pages`, in order.
 */
export interface StoredFile {
  id: Id
  childId: Id
  /** What the user chose at upload, or what extraction detected when they left it on auto. */
  kind: DocKind
  pages: FilePage[]
  /** YYYY-MM-DD, from the letter or entered at upload. */
  documentDate?: string
  issuer?: string
  /** Notes from extraction about the whole document. */
  warnings?: string[]
  uploadedAt: string
}

export const DOC_KIND_LABELS: Record<DocKind, string> = {
  referral: 'מכתב הפניה',
  discharge: 'מכתב שחרור',
  unknown: 'מסמך',
}

export const STATUS_LABELS: Record<TestStatus, string> = {
  to_schedule: 'לקבוע תור',
  scheduled: 'נקבע תור',
  done: 'בוצע',
}
