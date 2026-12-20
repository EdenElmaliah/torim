// Upload pipeline: picked files -> Claude extraction -> records ready to save.
// Nothing is saved here; the caller saves the letter and its items together.

import Anthropic from '@anthropic-ai/sdk'
import { childBirthFrom, extractDocument, ExtractionError, postProcess, type DocTypeChoice, type UploadedFile } from './extract'
import { newId } from '../data/store'
import type { Child, MedicalTest, StoredFile } from '../data/types'

// Claude's high-resolution vision limits (Sonnet 5.5): 2576 px on the long edge
// and about 4784 visual tokens of 28x28 px. Larger photos are downscaled by the
// API anyway, so we shrink them here to keep the upload small.
const MAX_EDGE = 2576
const MAX_PIXELS = 4784 * 28 * 28

export interface UploadInput {
  apiKey: string
  child: Child
  otherChildren: Child[]
  pages: File[]
  docType: DocTypeChoice
  /** Entered by the user when the photos do not show the letter's date. */
  manualDate?: string
  existing: MedicalTest[]
}

export interface UploadResult {
  file: StoredFile
  items: MedicalTest[]
  warnings: string[]
}

export async function runUpload(input: UploadInput): Promise<UploadResult> {
  const prepared = await Promise.all(input.pages.map(prepareForApi))
  const ex = await extractDocument(input.apiKey, prepared, input.docType)

  // A date written in the letter wins over one typed at upload.
  if (!ex.documentDate && input.manualDate) ex.documentDate = input.manualDate

  const fileId = newId()
  const now = new Date().toISOString()
  const records = postProcess(ex, {
    childId: input.child.id,
    child: childBirthFrom(input.child),
    sourceFileId: fileId,
    existing: input.existing,
  })

  const items: MedicalTest[] = records.map((r) => {
    const appt = r.appointment?.date
      ? {
          date: r.appointment.date,
          time: r.appointment.time ?? undefined,
          place: r.appointment.place ?? undefined,
          address: r.appointment.address ?? undefined,
        }
      : undefined
    // An appointment without a date can't go on the timeline; keep its place in the details.
    const apptPlace = !appt && r.appointment ? [r.appointment.place, r.appointment.address].filter(Boolean).join(', ') : ''
    const details = [r.details, apptPlace ? `מקום: ${apptPlace}` : ''].filter(Boolean).join('\n')
    return {
      id: newId(),
      childId: r.childId,
      name: r.name,
      reason: r.reason ?? undefined,
      referredBy: r.referredBy ?? undefined,
      referralDate: r.referralDate ?? undefined,
      validUntil: r.validUntil ?? undefined,
      targetDateText: r.targetDateText ?? undefined,
      targetDate: r.targetDate ?? undefined,
      details: details || undefined,
      status: appt ? 'scheduled' : 'to_schedule',
      source: 'document',
      sourceFileId: fileId,
      sourceQuote: r.sourceQuote,
      needsDetails: r.needsDetails,
      missingNotes: r.missingNotes.length ? r.missingNotes : undefined,
      possibleDuplicateOf: r.possibleDuplicateOf ?? undefined,
      appointment: appt,
      createdAt: now,
      updatedAt: now,
    }
  })

  const warnings = [...ex.warnings]
  const otherOwner = ex.patientName ? input.otherChildren.find((c) => namesMatch(ex.patientName!, c.name)) : undefined
  if (otherOwner && !namesMatch(ex.patientName!, input.child.name)) {
    warnings.push(`השם במכתב (${ex.patientName}) נראה כמו של ${otherOwner.name}. כדאי לבדוק שהפריטים נשמרו לילד/ה הנכון/ה.`)
  }
  if (items.length === 0 && warnings.length === 0) warnings.push('לא נמצאו במכתב בדיקות או ביקורות לביצוע.')

  const file: StoredFile = {
    id: fileId,
    childId: input.child.id,
    kind: input.docType !== 'auto' ? input.docType : ex.documentType === 'other' ? 'unknown' : ex.documentType,
    pages: input.pages.map((f) => ({ name: f.name, mimeType: f.type, blob: f })),
    documentDate: ex.documentDate ?? undefined,
    issuer: ex.issuer ?? undefined,
    warnings: warnings.length ? warnings : undefined,
    uploadedAt: now,
  }

  return { file, items, warnings }
}

/** First name match only; placeholder names like "ילד/ה א׳" never match. */
function namesMatch(written: string, appName: string): boolean {
  const first = appName.trim().split(/\s+/)[0]
  if (!first || first.length < 2 || first.includes('/')) return false
  return written.includes(first)
}

// ---------------------------------------------------------------------------
// Files -> API input
// ---------------------------------------------------------------------------

async function prepareForApi(file: File): Promise<UploadedFile> {
  if (file.type === 'application/pdf') return { mediaType: 'application/pdf', base64: await toBase64(file) }
  const img = await loadImage(file)
  const scale = Math.min(1, MAX_EDGE / Math.max(img.width, img.height), Math.sqrt(MAX_PIXELS / (img.width * img.height)))
  const w = Math.round(img.width * scale)
  const h = Math.round(img.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  canvas.getContext('2d')!.drawImage(img, 0, 0, w, h)
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', 0.88))
  if (!blob) throw new UploadError('image')
  return { mediaType: 'image/jpeg', base64: await toBase64(blob) }
}

function loadImage(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new UploadError('image'))
    }
    img.src = url
  })
}

function toBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result).split(',')[1] ?? '')
    r.onerror = () => reject(r.error)
    r.readAsDataURL(blob)
  })
}

// ---------------------------------------------------------------------------
// Errors -> Hebrew messages
// ---------------------------------------------------------------------------

export class UploadError extends Error {
  code: 'image'
  constructor(code: 'image') {
    super(code)
    this.code = code
  }
}

export function uploadErrorMessage(e: unknown): string {
  if (e instanceof UploadError) return 'לא הצלחתי לפתוח אחת התמונות. אפשר לנסות לצלם שוב או לבחור קובץ אחר.'
  if (e instanceof ExtractionError) {
    if (e.code === 'refusal') return 'Claude סירב לקרוא את המסמך. אפשר לנסות שוב, או להוסיף את הבדיקות ידנית.'
    if (e.code === 'truncated') return 'המסמך ארוך מדי לקריאה אחת. אפשר לנסות לשלוח פחות תמונות בכל פעם.'
    return 'התשובה שהתקבלה לא הייתה תקינה. אפשר לנסות שוב.'
  }
  if (e instanceof Anthropic.AuthenticationError) return 'מפתח ה-API לא תקין. אפשר לבדוק אותו בהגדרות.'
  if (e instanceof Anthropic.PermissionDeniedError) return 'למפתח ה-API אין הרשאה. אפשר לבדוק אותו בהגדרות.'
  if (e instanceof Anthropic.RateLimitError) return 'יותר מדי בקשות כרגע, או שנגמרה המכסה בחשבון. אפשר לנסות שוב בעוד דקה.'
  if (e instanceof Anthropic.BadRequestError) return `הבקשה נדחתה: ${e.message}`
  if (e instanceof Anthropic.APIConnectionError) return 'אין חיבור לאינטרנט, או שהחיבור נקטע. אפשר לנסות שוב.'
  if (e instanceof Anthropic.APIError) return `שגיאה מהשרת (${e.status ?? '?'}). אפשר לנסות שוב.`
  return 'משהו השתבש. אפשר לנסות שוב.'
}
