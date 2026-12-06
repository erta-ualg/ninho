import { useEffect, useState } from "react";
import MarketingListPage, { type MarketingField } from "./MarketingListPage";
import {
  addEvent,
  deleteEvent,
  EVENT_STATUSES,
  EVENT_TYPES,
  EVENT_VISIBILITIES,
  eventAudience,
  getEvents,
  updateEvent,
  type EventInput,
  type EventViewer,
  type TeamEvent,
} from "../../lib/events";
import { canEditMarketing } from "../../lib/auth";
import { useAuth } from "../../lib/authContext";

const fields: readonly MarketingField[] = [
  { key: "name", label: "Name", required: true },
  { key: "date", label: "Date", type: "date", required: true },
  { key: "time", label: "Time", type: "time" },
  { key: "location", label: "Location" },
  { key: "type", label: "Type", type: "select", options: EVENT_TYPES },
  { key: "expectedAttendees", label: "Expected attendees", type: "number" },
  { key: "status", label: "Status", type: "select", options: EVENT_STATUSES },
  {
    key: "visibility",
    label: "Visibility",
    type: "select",
    options: EVENT_VISIBILITIES,
  },
  { key: "notes", label: "Notes", type: "textarea" },
];
const empty: Record<string, string | number> = {
  name: "",
  date: "",
  time: "",
  location: "",
  type: "Other",
  expectedAttendees: 0,
  status: "planned",
  visibility: "public",
  notes: "",
};

export default function EventsPage() {
  const auth = useAuth();
  const editable =
    auth.state === "authorized" && canEditMarketing(auth.profile.department);
  const viewer: EventViewer =
    auth.state === "authorized"
      ? { department: auth.profile.department, username: auth.profile.username }
      : { department: "", username: "" };
  const [rows, setRows] = useState<TeamEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const reload = () =>
    getEvents(viewer)
      .then(setRows)
      .finally(() => setLoading(false));
  useEffect(() => {
    void reload();
  }, []);
  return (
    <MarketingListPage
      title="Events"
      description="Coordinate demos, workshops, recruitment, and team events."
      rows={rows}
      loading={loading}
      editable={editable}
      fields={fields}
      empty={empty}
      columns={[
        { key: "date", label: "Date" },
        { key: "name", label: "Name" },
        { key: "type", label: "Type" },
        { key: "location", label: "Location" },
        { key: "status", label: "Status" },
        { key: "visibility", label: "Visibility" },
      ]}
      getSearchText={(r) => `${r.name} ${r.type} ${r.location}`}
      formatCell={(r, key) =>
        key === "expectedAttendees"
          ? r.expectedAttendees
          : key === "visibility"
            ? r.visibility === "private"
              ? "Private"
              : "Public"
            : String((r as unknown as Record<string, unknown>)[key] || "—")
      }
      onSave={async (v, row) => {
        const values = v as unknown as Record<string, unknown>;
        const visibility =
          values.visibility === "private" ? "private" : "public";
        const creator =
          (row ? (row as TeamEvent).createdBy : "") ||
          (auth.state === "authorized" ? auth.profile.username : "");
        const input: EventInput = {
          name: String(values.name ?? ""),
          date: String(values.date ?? ""),
          time: String(values.time ?? ""),
          location: String(values.location ?? ""),
          type: String(values.type ?? ""),
          expectedAttendees: Number(values.expectedAttendees ?? 0),
          status: (values.status as EventInput["status"]) ?? "planned",
          notes: String(values.notes ?? ""),
          audience: eventAudience(visibility, creator),
          createdBy: creator,
        };
        if (row) await updateEvent(row.id, input);
        else await addEvent(input);
        await reload();
      }}
      onDelete={async (row) => {
        await deleteEvent(row.id);
        await reload();
      }}
    />
  );
}
