import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { db } from "./firebase";

export type BudgetEntryType = "income" | "expense";

export const BUDGET_ENTRY_TYPES: BudgetEntryType[] = ["income", "expense"];

export const BUDGET_CATEGORIES = [
  "Sponsorship",
  "University grant",
  "Merchandise",
  "Travel & logistics",
  "Competition entry fees",
  "Tools & equipment",
  "Events & workshops",
  "Other",
] as const;

export interface BudgetEntry {
  id: string;
  type: BudgetEntryType;
  category: string;
  description: string;
  amount: number;
  date: string;
  addedBy: string;
  createdAt: Date;
}

const COLLECTION = "budget_entries";

function toDate(value: unknown): Date {
  if (value instanceof Date) return value;
  if (
    value &&
    typeof value === "object" &&
    "toDate" in value &&
    typeof (value as { toDate?: unknown }).toDate === "function"
  ) {
    return (value as { toDate: () => Date }).toDate();
  }
  return new Date(0);
}

function toNumber(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function mapDoc(d: {
  id: string;
  data: () => Record<string, unknown>;
}): BudgetEntry {
  const data = d.data() as Record<string, unknown>;
  return {
    id: d.id,
    type: data.type === "expense" ? "expense" : "income",
    category: typeof data.category === "string" ? data.category : "Other",
    description:
      typeof data.description === "string" ? data.description : "",
    amount: toNumber(data.amount),
    date: typeof data.date === "string" ? data.date : "",
    addedBy: typeof data.addedBy === "string" ? data.addedBy : "",
    createdAt: toDate(data.createdAt),
  };
}

/** Fetch every budget ledger entry, most recent date first. */
export async function getBudgetEntries(): Promise<BudgetEntry[]> {
  const snap = await getDocs(collection(db, COLLECTION));
  return snap.docs.map(mapDoc).sort((a, b) => b.date.localeCompare(a.date));
}

export type BudgetEntryInput = {
  type: BudgetEntryType;
  category: string;
  description: string;
  amount: number;
  date: string;
};

export async function addBudgetEntry(
  input: BudgetEntryInput,
  addedBy: string,
): Promise<void> {
  await addDoc(collection(db, COLLECTION), {
    ...input,
    amount: toNumber(input.amount),
    addedBy,
    createdAt: serverTimestamp(),
  });
}

export async function updateBudgetEntry(
  id: string,
  input: BudgetEntryInput,
): Promise<void> {
  await setDoc(
    doc(db, COLLECTION, id),
    { ...input, amount: toNumber(input.amount) },
    { merge: true },
  );
}

export async function deleteBudgetEntry(id: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTION, id));
}
