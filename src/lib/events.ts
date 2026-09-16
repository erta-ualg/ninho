import { addDoc, collection, deleteDoc, doc, getDocs, serverTimestamp, setDoc } from 'firebase/firestore'
import { db } from './firebase'

export type EventStatus = 'planned' | 'confirmed' | 'done'

export interface TeamEvent {
  id: string
  name: string
  date: string
  time: string
  location: string
  type: string
  expectedAttendees: number
  status: EventStatus
  notes: string
  createdAt: Date
}

const COLLECTION = 'events'

export const EVENT_STATUSES: EventStatus[] = ['planned', 'confirmed', 'done']

export const EVENT_TYPES = ['Demo', 'Sponsor day', 'Competition', 'Workshop', 'Recruitment', 'Other']

function toDate(value: unknown): Date {
  if (value instanceof Date) return value
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as { toDate?: unknown }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate()
  }
  return new Date(0)
}

/** Coerces to a finite number, falling back to 0 (rejects NaN and +-Infinity). */
function toFiniteNumber(value: unknown): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

function mapDoc(d: { id: string; data: () => Record<string, unknown> }): TeamEvent {
  const data = d.data() as Record<string, unknown>
  return {
    id: d.id,
    name: typeof data.name === 'string' ? data.name : '',
    date: typeof data.date === 'string' ? data.date : '',
    time: typeof data.time === 'string' ? data.time : '',
    location: typeof data.location === 'string' ? data.location : '',
    type: typeof data.type === 'string' ? data.type : '',
    expectedAttendees: toFiniteNumber(data.expectedAttendees),
    status: (data.status as EventStatus) ?? 'planned',
    notes: typeof data.notes === 'string' ? data.notes : '',
    createdAt: toDate(data.createdAt),
  }
}

export async function getEvents(): Promise<TeamEvent[]> {
  const snap = await getDocs(collection(db, COLLECTION))
  return snap.docs.map(mapDoc).sort((a, b) => (a.date || '').localeCompare(b.date || ''))
}

export type EventInput = {
  name: string
  date: string
  time: string
  location: string
  type: string
  expectedAttendees: number
  status: EventStatus
  notes: string
}

export async function addEvent(input: EventInput): Promise<void> {
  await addDoc(collection(db, COLLECTION), {
    ...input,
    expectedAttendees: toFiniteNumber(input.expectedAttendees),
    createdAt: serverTimestamp(),
  })
}

export async function updateEvent(id: string, input: EventInput): Promise<void> {
  await setDoc(
    doc(db, COLLECTION, id),
    { ...input, expectedAttendees: toFiniteNumber(input.expectedAttendees) },
    { merge: true },
  )
}

export async function deleteEvent(id: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTION, id))
}
