import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./firebase";

export type AssetKind = "logo" | "photo" | "video" | "document" | "other";

export interface MediaAsset {
  id: string;
  name: string;
  kind: AssetKind;
  /** Storage path or external URL. */
  url: string;
  uploadedBy: string;
  createdAt: Date;
}

const COLLECTION = "media_assets";

export const ASSET_KINDS: AssetKind[] = [
  "logo",
  "photo",
  "video",
  "document",
  "other",
];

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
}): MediaAsset {
  const data = d.data() as Record<string, unknown>;
  return {
    id: d.id,
    name: typeof data.name === "string" ? data.name : "",
    kind: (data.kind as AssetKind) ?? "other",
    url: typeof data.url === "string" ? data.url : "",
    uploadedBy: typeof data.uploadedBy === "string" ? data.uploadedBy : "",
    createdAt: toDate(data.createdAt),
  };
}

export async function getMediaAssets(): Promise<MediaAsset[]> {
  const snap = await getDocs(collection(db, COLLECTION));
  return snap.docs
    .map(mapDoc)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export type MediaAssetInput = {
  name: string;
  kind: AssetKind;
  url: string;
};

export async function addMediaAsset(
  input: MediaAssetInput,
  uploadedBy: string,
): Promise<void> {
  await addDoc(collection(db, COLLECTION), {
    ...input,
    uploadedBy,
    createdAt: serverTimestamp(),
  });
}

export async function deleteMediaAsset(id: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTION, id));
}
