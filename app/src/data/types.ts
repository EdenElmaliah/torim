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
  appointment?: Appointment
  createdAt: string
  updatedAt: string
}

/** An uploaded referral or discharge letter, kept as the original blob. */
export interface StoredFile {
  id: Id
  name: string
  mimeType: string
  kind: 'referral' | 'discharge' | 'unknown'
  blob: Blob
  uploadedAt: string
}

export const STATUS_LABELS: Record<TestStatus, string> = {
  to_schedule: 'לקבוע תור',
  scheduled: 'נקבע תור',
  done: 'בוצע',
}
