import { addDoc, collection, deleteDoc, doc, getDocs, serverTimestamp, setDoc } from 'firebase/firestore'
import { db } from './firebase'

export interface DepartmentTask {
  id: string
  /** Department page key this task belongs to, e.g. 'deps-dynamics'. */
  department: string
  title: string
  completed: boolean
  createdBy: string
  createdAt: Date
  completedAt: Date | null
}

const COLLECTION = 'tasks'

function toDate(value: unknown): Date {
  if (value instanceof Date) return value
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as { toDate?: unknown }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate()
  }
  return new Date(0)
}

function mapDoc(d: { id: string; data: () => Record<string, unknown> }): DepartmentTask {
  const data = d.data() as Record<string, unknown>
  return {
    id: d.id,
    department: typeof data.department === 'string' ? data.department : '',
    title: typeof data.title === 'string' ? data.title : '',
    completed: Boolean(data.completed),
    createdBy: typeof data.createdBy === 'string' ? data.createdBy : '',
    createdAt: toDate(data.createdAt),
    completedAt: data.completedAt ? toDate(data.completedAt) : null,
  }
}

/** Fetch all tasks for a department page key, newest first. */
export async function getTasks(department: string): Promise<DepartmentTask[]> {
  const snap = await getDocs(collection(db, COLLECTION))
  return snap.docs
    .map(mapDoc)
    .filter(t => t.department === department)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
}

export async function addTask(department: string, title: string, createdBy: string): Promise<void> {
  await addDoc(collection(db, COLLECTION), {
    department,
    title,
    completed: false,
    createdBy,
    createdAt: serverTimestamp(),
    completedAt: null,
  })
}

export async function deleteTask(id: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTION, id))
}

/** Set a task's completed state; records completedAt when completing. */
export async function setTaskCompleted(id: string, completed: boolean): Promise<void> {
  await setDoc(
    doc(db, COLLECTION, id),
    {
      completed,
      completedAt: completed ? serverTimestamp() : null,
    },
    { merge: true },
  )
}
