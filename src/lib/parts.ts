import { collection, getDocs, query, orderBy } from 'firebase/firestore'
import { db } from './firebase'

export interface Part {
  id: string
  displayName: string
  system: string
  system_code: string
  weMade: boolean
  supplier: string
  material: string
  cost_eur: number
  weight_g: number
  status: string
  cad_url: string
  rationale: string
  qty_per_car: number
  qty_spares: number
  is_assembly: boolean
  parent_assembly: string
  processes: string[]
  fasteners: string[]
  datasheet_url: string
  certifications: string[]
  serial_number: string
  comments: string
  cost_eur_total: number
  fsg_part_no: string
  assembly: string
  sub_assembly: string
  makebuy: string
}

/**
 * One-shot fetch of all parts from Firestore, sorted by id for deterministic ordering.
 * Returns a plain array; callers can `await getParts()` e.g. in a useEffect or handler.
 */
export async function getParts(): Promise<Part[]> {
  const q = query(collection(db, 'parts'), orderBy('id'))
  const snap = await getDocs(q)
  return snap.docs.map(d => ({
    id: d.id,
    ...(d.data() as Omit<Part, 'id'>),
  }))
}