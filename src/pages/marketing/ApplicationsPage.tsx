import { useEffect, useState } from "react";
import MarketingListPage, { type MarketingField } from "./MarketingListPage";
import {
  addApplication,
  APPLICATION_STATUSES,
  deleteApplication,
  getApplications,
  updateApplication,
  type Application,
  type ApplicationInput,
} from "../../lib/applications";
import { canEditMarketing } from "../../lib/auth";
import { useAuth } from "../../lib/authContext";

const fields: readonly MarketingField[] = [
  { key: "name", label: "Name", required: true },
  { key: "email", label: "Email", type: "text", required: true },
  { key: "role", label: "Role" },
  {
    key: "status",
    label: "Status",
    type: "select",
    options: APPLICATION_STATUSES,
  },
  { key: "appliedDate", label: "Applied date", type: "date" },
  { key: "notes", label: "Notes", type: "textarea" },
];
const empty: Record<string, string | number> = {
  name: "",
  email: "",
  role: "",
  status: "received",
  appliedDate: "",
  notes: "",
};

export default function ApplicationsPage() {
  const auth = useAuth();
  const editable =
    auth.state === "authorized" && canEditMarketing(auth.profile.department);
  const [rows, setRows] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const reload = () =>
    getApplications()
      .then(setRows)
      .finally(() => setLoading(false));
  useEffect(() => {
    void reload();
  }, []);
  return (
    <MarketingListPage
      title="Applications"
      description="Track Marketing applicants from receipt through onboarding."
      rows={rows}
      loading={loading}
      editable={editable}
      fields={fields}
      empty={empty}
      columns={[
        { key: "name", label: "Name" },
        { key: "email", label: "Email" },
        { key: "role", label: "Role" },
        { key: "status", label: "Status" },
        { key: "appliedDate", label: "Applied" },
      ]}
      getSearchText={(r) => `${r.name} ${r.email} ${r.role} ${r.status}`}
      onSave={async (v, row) => {
        const input = v as unknown as ApplicationInput;
        if (row) await updateApplication(row.id, input);
        else await addApplication(input);
        await reload();
      }}
      onDelete={async (row) => {
        await deleteApplication(row.id);
        await reload();
      }}
    />
  );
}
