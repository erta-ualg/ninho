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

export type OutreachStage =
  "lead" | "contacted" | "contact_again" | "signed" | "closed" | "lost";
export type OutreachOutcome = "waiting" | "rejected" | "ignored" | "signed";

export interface OutreachItem {
  id: string;
  company: string;
  stage: OutreachStage;
  level: string;
  services: string;
  dateOfContact: string;
  contact: string;
  responsible: string;
  contacts: string;
  notes: string;
  region: string;
  category: string;
  outcome: OutreachOutcome;
  createdAt: Date;
}

const COLLECTION = "outreach";

export const OUTREACH_STAGES: OutreachStage[] = [
  "lead",
  "contacted",
  "contact_again",
  "signed",
  "closed",
  "lost",
];
export const OUTREACH_OUTCOMES: OutreachOutcome[] = [
  "waiting",
  "rejected",
  "ignored",
  "signed",
];

// Legal suffixes stripped before comparing, so "Bosch GmbH" matches "Bosch Ltda".
const COMPANY_SUFFIXES = new Set([
  "ltda",
  "lda",
  "sa",
  "gmbh",
  "inc",
  "llc",
  "bv",
  "nv",
  "plc",
  "co",
]);

export function normalizeCompanyName(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function coreTokens(normalized: string): string[] {
  const tokens = normalized.split(" ").filter(Boolean);
  while (tokens.length > 1 && COMPANY_SUFFIXES.has(tokens[tokens.length - 1]!))
    tokens.pop();
  return tokens;
}

function isTokenPrefix(a: string[], b: string[]): boolean {
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  if (short.length === long.length) return false;
  if (short.length === 1 && short[0]!.length < 2) return false;
  return short.every((token, i) => token === long[i]);
}

/**
 * Best existing outreach row that looks like a duplicate of `company`.
 * Matches exact/core-equal names (score 3) or names where one is a token
 * prefix of the other (score 2, e.g. "Bosch" vs "Bosch Portugal").
 * Rows come newest-first, so ties resolve to the most recent record.
 */
export function findPotentialDuplicate(
  items: OutreachItem[],
  company: string,
  excludeId?: string,
): OutreachItem | null {
  const tokens = coreTokens(normalizeCompanyName(company));
  if (tokens.length === 0) return null;
  let best: { item: OutreachItem; score: number } | null = null;
  for (const item of items) {
    if (item.id === excludeId) continue;
    const other = coreTokens(normalizeCompanyName(item.company));
    if (other.length === 0) continue;
    let score = 0;
    if (tokens.join(" ") === other.join(" ")) score = 3;
    else if (isTokenPrefix(tokens, other)) score = 2;
    if (score > 0 && (!best || score > best.score)) best = { item, score };
  }
  return best?.item ?? null;
}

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

function mapDoc(d: {
  id: string;
  data: () => Record<string, unknown>;
}): OutreachItem {
  const data = d.data() as Record<string, unknown>;
  return {
    id: d.id,
    company: typeof data.company === "string" ? data.company : "",
    stage: (data.stage as OutreachStage) ?? "lead",
    level: typeof data.level === "string" ? data.level : "",
    services: typeof data.services === "string" ? data.services : "",
    dateOfContact:
      typeof data.dateOfContact === "string" ? data.dateOfContact : "",
    contact: typeof data.contact === "string" ? data.contact : "",
    responsible: typeof data.responsible === "string" ? data.responsible : "",
    contacts: typeof data.contacts === "string" ? data.contacts : "",
    notes: typeof data.notes === "string" ? data.notes : "",
    region: typeof data.region === "string" ? data.region : "",
    category: typeof data.category === "string" ? data.category : "",
    outcome: (data.outcome as OutreachOutcome) ?? "waiting",
    createdAt: toDate(data.createdAt),
  };
}

export async function getOutreach(): Promise<OutreachItem[]> {
  const snap = await getDocs(collection(db, COLLECTION));
  return snap.docs
    .map(mapDoc)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export type OutreachInput = {
  company: string;
  stage: OutreachStage;
  level: string;
  services: string;
  dateOfContact: string;
  contact: string;
  responsible: string;
  contacts: string;
  notes: string;
  region: string;
  category: string;
  outcome: OutreachOutcome;
};

export async function addOutreach(input: OutreachInput): Promise<void> {
  await addDoc(collection(db, COLLECTION), {
    ...input,
    createdAt: serverTimestamp(),
  });
}

export async function updateOutreach(
  id: string,
  input: OutreachInput,
): Promise<void> {
  await setDoc(doc(db, COLLECTION, id), { ...input }, { merge: true });
}

export async function deleteOutreach(id: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTION, id));
}
