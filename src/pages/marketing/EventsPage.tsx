import { useEffect, useState } from "react";
import MarketingListPage, { type MarketingField } from "./MarketingListPage";
import {
  addEvent,
  deleteEvent,
  EVENT_STATUSES,
  EVENT_TYPES,
  getEvents,
  updateEvent,
  type EventInput,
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
  notes: "",
};

export default function EventsPage() {
  const auth = useAuth();
  const editable =
    auth.state === "authorized" && canEditMarketing(auth.profile.department);
  const [rows, setRows] = useState<TeamEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const reload = () =>
    getEvents()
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
      ]}
      getSearchText={(r) => `${r.name} ${r.type} ${r.location}`}
      formatCell={(r, key) =>
        key === "expectedAttendees"
          ? r.expectedAttendees
          : String((r as unknown as Record<string, unknown>)[key] || "—")
      }
      onSave={async (v, row) => {
        const input = v as unknown as EventInput;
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
