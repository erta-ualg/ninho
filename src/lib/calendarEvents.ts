import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "./firebase";
import { isLeader, type LeadershipRole } from "./leadership";

export type CalendarEventKind = "event" | "deadline" | "meeting" | "reminder";
export type CalendarEventSource = "manual" | "task" | "poll";

export interface CalendarEvent {
  id: string;
  kind: CalendarEventKind;
  title: string;
  description: string;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  allDay: boolean;
  category: string;
  /** `public` (whole team), department keys, usernames, or `leadership`. */
  audience: string[];
  assignees: string[];
  departments: string[];
  createdBy: string;
  source: CalendarEventSource;
  sourceId: string;
  competitionId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CalendarEventInput {
  kind: CalendarEventKind;
  title: string;
  description?: string;
  startDate: string;
  startTime?: string;
  endDate: string;
  endTime?: string;
  allDay?: boolean;
  category?: string;
  audience: string[];
  assignees?: string[];
  departments?: string[];
  createdBy: string;
  source?: CalendarEventSource;
  sourceId?: string;
  competitionId?: string;
}

export type CalendarEventChanges = Partial<
  Omit<CalendarEventInput, "createdBy">
>;

export type CalendarViewer = {
  department: string;
  username: string;
  leadership: LeadershipRole[];
};

export interface EventAudienceInput {
  /** Whole team. */
  public?: boolean;
  departments?: string[];
  assignees?: string[];
  leadership?: boolean;
}

const COLLECTION = "calendar_events";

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

function dateKey(date: Date): string {
  if (date.getTime() === 0) return "";
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter(
        (entry): entry is string => typeof entry === "string" && entry !== "",
      )
    : [];
}

function isKind(value: unknown): value is CalendarEventKind {
  return (
    value === "event" ||
    value === "deadline" ||
    value === "meeting" ||
    value === "reminder"
  );
}

function isSource(value: unknown): value is CalendarEventSource {
  return value === "manual" || value === "task" || value === "poll";
}

/**
 * Build the audience array used by both the queries and the Firestore rules.
 * `public` means every team member; `leadership` means any TL/DL/TD.
 */
export function buildEventAudience(input: EventAudienceInput): string[] {
  const audience = new Set<string>();
  if (input.public) audience.add("public");
  for (const department of input.departments ?? []) {
    if (department !== "") audience.add(department);
  }
  for (const username of input.assignees ?? []) {
    if (username !== "") audience.add(username);
  }
  if (input.leadership) audience.add("leadership");
  return audience.size > 0 ? [...audience] : ["public"];
}

function mapDoc(d: {
  id: string;
  data: () => Record<string, unknown>;
}): CalendarEvent {
  const data = d.data() as Record<string, unknown>;
  return {
    id: d.id,
    kind: isKind(data.kind) ? data.kind : "event",
    title: typeof data.title === "string" ? data.title : "",
    description: typeof data.description === "string" ? data.description : "",
    startDate: typeof data.startDate === "string" ? data.startDate : "",
    startTime: typeof data.startTime === "string" ? data.startTime : "",
    endDate: typeof data.endDate === "string" ? data.endDate : "",
    endTime: typeof data.endTime === "string" ? data.endTime : "",
    allDay: Boolean(data.allDay),
    category: typeof data.category === "string" ? data.category : "",
    audience: stringArray(data.audience),
    assignees: stringArray(data.assignees),
    departments: stringArray(data.departments),
    createdBy: typeof data.createdBy === "string" ? data.createdBy : "",
    source: isSource(data.source) ? data.source : "manual",
    sourceId: typeof data.sourceId === "string" ? data.sourceId : "",
    competitionId:
      typeof data.competitionId === "string" ? data.competitionId : "",
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

function compareEvents(a: CalendarEvent, b: CalendarEvent): number {
  return (
    a.startDate.localeCompare(b.startDate) ||
    a.startTime.localeCompare(b.startTime) ||
    a.title.localeCompare(b.title)
  );
}

/** Fetch events visible to a viewer: public, department, assigned, or leadership. */
export async function getEventsForViewer(
  viewer: CalendarViewer,
): Promise<CalendarEvent[]> {
  const audience = ["public", viewer.department, viewer.username].filter(
    (value) => value !== "",
  );
  if (isLeader(viewer)) audience.push("leadership");
  const snap = await getDocs(
    query(
      collection(db, COLLECTION),
      where("audience", "array-contains-any", audience),
    ),
  );
  return snap.docs.map(mapDoc).sort(compareEvents);
}

/** Fetch upcoming deadlines visible to a viewer, soonest first. */
export async function getUpcomingDeadlines(
  viewer: CalendarViewer,
  today = dateKey(new Date()),
): Promise<CalendarEvent[]> {
  const events = await getEventsForViewer(viewer);
  return events
    .filter((event) => {
      const deadline = event.endDate || event.startDate;
      return event.kind === "deadline" && deadline !== "" && deadline >= today;
    })
    .sort((a, b) => {
      const aDate = a.endDate || a.startDate;
      const bDate = b.endDate || b.startDate;
      return aDate.localeCompare(bDate) || a.title.localeCompare(b.title);
    });
}

export async function addEvent(input: CalendarEventInput): Promise<string> {
  const audience = input.audience.length > 0 ? input.audience : ["public"];
  const ref = await addDoc(collection(db, COLLECTION), {
    kind: input.kind,
    title: input.title.trim(),
    description: (input.description ?? "").trim(),
    startDate: input.startDate,
    startTime: input.startTime ?? "",
    endDate: input.endDate,
    endTime: input.endTime ?? "",
    allDay: Boolean(input.allDay),
    category: (input.category ?? "").trim(),
    audience: [...new Set(audience)],
    assignees: stringArray(input.assignees),
    departments: stringArray(input.departments),
    createdBy: input.createdBy,
    source: input.source ?? "manual",
    sourceId: input.sourceId ?? "",
    competitionId: input.competitionId ?? "",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateEvent(
  id: string,
  changes: CalendarEventChanges,
): Promise<void> {
  const payload: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(changes)) {
    if (value !== undefined) payload[key] = value;
  }
  await updateDoc(doc(db, COLLECTION, id), {
    ...payload,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteEvent(id: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTION, id));
}
