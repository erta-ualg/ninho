import { collection, doc, getDocs, serverTimestamp, setDoc } from 'firebase/firestore'
import { db } from './firebase'

export const SOFTWARE_AREAS = [
  { code: 'electronics-programming', label: 'Electronics Programming' },
  { code: 'telemetry', label: 'Telemetry' },
  { code: 'software-project', label: 'Software Project' },
] as const

export type SoftwareAreaCode = (typeof SOFTWARE_AREAS)[number]['code']

export interface SoftwareReport {
  code: string
  completion: number
  note: string
  reportedBy: string
  updatedAt: Date
}

const COLLECTION = 'software_status'

export async function getSoftwareReports(): Promise<Map<string, SoftwareReport>> {
  const snap = await getDocs(collection(db, COLLECTION))
  const map = new Map<string, SoftwareReport>()
  for (const d of snap.docs) {
    const data = d.data() as Record<string, unknown>
    map.set(d.id, {
      code: d.id,
      completion: clampPercent(Number(data.completion)),
      note: typeof data.note === 'string' ? data.note : '',
      reportedBy: typeof data.reportedBy === 'string' ? data.reportedBy : '',
      updatedAt: toDate(data.updatedAt),
    })
  }
  return map
}

export async function saveSoftwareReport(input: {
  code: string
  completion: number
  note: string
  reportedBy: string
}): Promise<void> {
  await setDoc(
    doc(db, COLLECTION, input.code),
    {
      completion: clampPercent(input.completion),
      note: input.note.trim(),
      reportedBy: input.reportedBy.trim(),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  )
}

function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(100, Math.max(0, Math.round(value)))
}

function toDate(value: unknown): Date {
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as { toDate?: unknown }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate()
  }
  if (typeof value === 'string') {
    const parsed = new Date(value)
    if (!Number.isNaN(parsed.getTime())) return parsed
  }
  return new Date(0)
}
