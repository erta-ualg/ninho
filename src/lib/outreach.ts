import { addDoc, collection, deleteDoc, doc, getDocs, serverTimestamp, setDoc } from 'firebase/firestore'
import { db } from './firebase'

export type OutreachStage = 'lead' | 'contacted' | 'meeting' | 'signed' | 'closed' | 'lost'

export interface OutreachItem {
  id: string
  company: string
  contact: string
  email: string
  stage: OutreachStage
  nextFollowUp: string
  owner: string
  notes: string
  createdAt: Date
}

const COLLECTION = 'outreach'

export const OUTREACH_STAGES: OutreachStage[] = ['lead', 'contacted', 'meeting', 'signed', 'closed', 'lost']

function toDate(value: unknown): Date {
  if (value instanceof Date) return value
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as { toDate?: unknown }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate()
  }
  return new Date(0)
}

function mapDoc(d: { id: string; data: () => Record<string, unknown> }): OutreachItem {
  const data = d.data() as Record<string, unknown>
  return {
    id: d.id,
    company: typeof data.company === 'string' ? data.company : '',
    contact: typeof data.contact === 'string' ? data.contact : '',
    email: typeof data.email === 'string' ? data.email : '',
    stage: (data.stage as OutreachStage) ?? 'lead',
    nextFollowUp: typeof data.nextFollowUp === 'string' ? data.nextFollowUp : '',
    owner: typeof data.owner === 'string' ? data.owner : '',
    notes: typeof data.notes === 'string' ? data.notes : '',
    createdAt: toDate(data.createdAt),
  }
}

export async function getOutreach(): Promise<OutreachItem[]> {
  const snap = await getDocs(collection(db, COLLECTION))
  return snap.docs.map(mapDoc).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
}

export type OutreachInput = {
  company: string
  contact: string
  email: string
  stage: OutreachStage
  nextFollowUp: string
  owner: string
  notes: string
}

export async function addOutreach(input: OutreachInput): Promise<void> {
  await addDoc(collection(db, COLLECTION), { ...input, createdAt: serverTimestamp() })
}

export async function updateOutreach(id: string, input: OutreachInput): Promise<void> {
  await setDoc(doc(db, COLLECTION, id), { ...input }, { merge: true })
}

export async function deleteOutreach(id: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTION, id))
}
