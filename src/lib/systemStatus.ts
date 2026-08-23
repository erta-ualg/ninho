import { collection, doc, getDocs, serverTimestamp, setDoc } from 'firebase/firestore'
import { db } from './firebase'

export interface SystemStatus {
  code: string
  /** Reported completion, 0–100. */
  completion: number
  /** Free-form comment from the department. */
  note: string
  /** Who filed the report. */
  reportedBy: string
  /** When it was filed. */
  updatedAt: Date
}

/**
 * One-shot read of the `system_status` collection.
 * Each document's id must be a system code (BR, DT, ET, FR, LV, MS, ST, SU, WT)
 * and carries: completion, note, reportedBy, updatedAt.
 * Departments create/update these docs themselves (Firebase console for now).
 */
export async function getSystemStatuses(): Promise<Map<string, SystemStatus>> {
  const snap = await getDocs(collection(db, 'system_status'))
  const map = new Map<string, SystemStatus>()
  for (const doc of snap.docs) {
    const data = doc.data() as Record<string, unknown>
    map.set(doc.id, {
      code: doc.id,
      completion: clampPercent(Number(data.completion)),
      note: typeof data.note === 'string' ? data.note : '',
      reportedBy: typeof data.reportedBy === 'string' ? data.reportedBy : '',
      updatedAt: toDate(data.updatedAt),
    })
  }
  return map
}

function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(100, Math.max(0, Math.round(value)))
}

function toDate(value: unknown): Date {
  // Firestore Timestamp
  if (value && typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') {
    return value.toDate()
  }
  // ISO string fallback
  if (typeof value === 'string') {
    const parsed = new Date(value)
    if (!Number.isNaN(parsed.getTime())) return parsed
  }
  return new Date(0)
}

/**
 * Create or update a department's completion report.
 * Writes to system_status/{code} with merge, so partial docs are safe.
 */
export async function saveSystemStatus(input: {
  code: string
  completion: number
  note: string
  reportedBy: string
}): Promise<void> {
  await setDoc(
    doc(db, 'system_status', input.code),
    {
      completion: clampPercent(input.completion),
      note: input.note.trim(),
      reportedBy: input.reportedBy.trim(),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  )
}
