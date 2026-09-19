import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
  arrayUnion,
} from "firebase/firestore";
import { db } from "./firebase";

export type SponsorTier =
  | "platinum"
  | "gold"
  | "silver"
  | "bronze"
  | "partner"
  | "in-kind"
  | "lead";
export type SponsorStatus = "active" | "pending" | "lost" | "lead";

export const SPONSOR_TIERS: { value: SponsorTier; label: string }[] = [
  { value: "platinum", label: "Platinum" },
  { value: "gold", label: "Gold" },
  { value: "silver", label: "Silver" },
  { value: "bronze", label: "Bronze" },
  { value: "partner", label: "Partner" },
  { value: "in-kind", label: "In-kind" },
  { value: "lead", label: "Lead" },
];

export const SPONSOR_STATUSES: { value: SponsorStatus; label: string }[] = [
  { value: "lead", label: "Lead" },
  { value: "pending", label: "Pending" },
  { value: "active", label: "Active" },
  { value: "lost", label: "Lost" },
];

export interface SponsorNote {
  text: string;
  by: string;
  at: Date;
}

export interface Sponsor {
  id: string;
  name: string;
  tier: SponsorTier;
  status: SponsorStatus;
  industry: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  committed: number;
  contribution: string;
  partnershipStart: string;
  partnershipEnd: string;
  responsible: string;
  lastInstagramPost: string;
  lastLinkedinPost: string;
  notes: SponsorNote[];
  createdAt: Date;
  updatedAt: Date;
}

const COLLECTION = "sponsors";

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
  if (typeof value === "string") {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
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
}): Sponsor {
  const data = d.data() as Record<string, unknown>;
  const rawNotes = Array.isArray(data.notes)
    ? (data.notes as Record<string, unknown>[])
    : [];
  return {
    id: d.id,
    name: typeof data.name === "string" ? data.name : "",
    tier: (data.tier as SponsorTier) ?? "lead",
    status: (data.status as SponsorStatus) ?? "lead",
    industry: typeof data.industry === "string" ? data.industry : "",
    contactName: typeof data.contactName === "string" ? data.contactName : "",
    contactEmail:
      typeof data.contactEmail === "string" ? data.contactEmail : "",
    contactPhone:
      typeof data.contactPhone === "string" ? data.contactPhone : "",
    committed: toNumber(data.committed),
    contribution:
      typeof data.contribution === "string" ? data.contribution : "",
    partnershipStart:
      typeof data.partnershipStart === "string" ? data.partnershipStart : "",
    partnershipEnd:
      typeof data.partnershipEnd === "string" ? data.partnershipEnd : "",
    responsible:
      typeof data.responsible === "string" ? data.responsible : "",
    lastInstagramPost:
      typeof data.lastInstagramPost === "string" ? data.lastInstagramPost : "",
    lastLinkedinPost:
      typeof data.lastLinkedinPost === "string" ? data.lastLinkedinPost : "",
    notes: rawNotes.map((n) => ({
      text: typeof n.text === "string" ? n.text : "",
      by: typeof n.by === "string" ? n.by : "",
      at: toDate(n.at),
    })),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

export async function getSponsors(): Promise<Sponsor[]> {
  const snap = await getDocs(collection(db, COLLECTION));
  return snap.docs.map(mapDoc).sort((a, b) => a.name.localeCompare(b.name));
}

export type SponsorInput = {
  name: string;
  tier: SponsorTier;
  status: SponsorStatus;
  industry: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  committed: number;
  contribution: string;
  partnershipStart: string;
  partnershipEnd: string;
  responsible: string;
  lastInstagramPost: string;
  lastLinkedinPost: string;
};

export type SponsorNoteInput = {
  text: string;
  by: string;
  at?: unknown;
};

export async function addSponsor(
  input: SponsorInput,
  initialNotes: SponsorNoteInput[] = [],
): Promise<void> {
  // Note timestamps use a real client Date — serverTimestamp() is not supported inside arrays.
  await addDoc(collection(db, COLLECTION), {
    ...input,
    committed: toNumber(input.committed),
    notes: initialNotes.map((n) => ({
      text: n.text,
      by: n.by,
      at: n.at instanceof Date ? n.at : new Date(),
    })),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function updateSponsor(
  id: string,
  input: SponsorInput,
): Promise<void> {
  await setDoc(
    doc(db, COLLECTION, id),
    {
      ...input,
      committed: toNumber(input.committed),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}

export async function addSponsorNote(
  id: string,
  text: string,
  by: string,
): Promise<void> {
  // Note timestamp uses a real client Date — serverTimestamp() is not supported inside arrays
  // (including via arrayUnion).
  await updateDoc(doc(db, COLLECTION, id), {
    notes: arrayUnion({ text, by, at: new Date() }),
    updatedAt: serverTimestamp(),
  });
}

export async function deleteSponsorNote(
  id: string,
  note: SponsorNote,
): Promise<void> {
  const snapshot = await getDoc(doc(db, COLLECTION, id));
  if (!snapshot.exists()) return;

  const data = snapshot.data() as Record<string, unknown>;
  const rawNotes = Array.isArray(data.notes)
    ? (data.notes as Record<string, unknown>[])
    : [];
  const noteIndex = rawNotes.findIndex(
    (raw) =>
      raw.text === note.text &&
      raw.by === note.by &&
      toDate(raw.at).getTime() === note.at.getTime(),
  );
  if (noteIndex < 0) return;

  await updateDoc(doc(db, COLLECTION, id), {
    notes: rawNotes.filter((_, index) => index !== noteIndex),
    updatedAt: serverTimestamp(),
  });
}
