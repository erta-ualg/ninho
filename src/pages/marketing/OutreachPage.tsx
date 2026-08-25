import { useEffect, useState } from "react";
import MarketingListPage, { type MarketingField } from "./MarketingListPage";
import {
  addOutreach,
  deleteOutreach,
  getOutreach,
  OUTREACH_STAGES,
  updateOutreach,
  type OutreachInput,
  type OutreachItem,
} from "../../lib/outreach";
import { canEditMarketing } from "../../lib/auth";
import { useAuth } from "../../lib/authContext";

const fields: readonly MarketingField[] = [
  { key: "company", label: "Company", required: true },
  { key: "contact", label: "Contact" },
  { key: "email", label: "Email" },
  { key: "stage", label: "Stage", type: "select", options: OUTREACH_STAGES },
  { key: "nextFollowUp", label: "Next follow-up", type: "date" },
  { key: "owner", label: "Owner" },
  { key: "notes", label: "Notes", type: "textarea" },
];
const empty: Record<string, string | number> = {
  company: "",
  contact: "",
  email: "",
  stage: "lead",
  nextFollowUp: "",
  owner: "",
  notes: "",
};
export default function OutreachPage() {
  const auth = useAuth();
  const editable =
    auth.state === "authorized" && canEditMarketing(auth.profile.department);
  const [rows, setRows] = useState<OutreachItem[]>([]);
  const [loading, setLoading] = useState(true);
  const reload = () =>
    getOutreach()
      .then(setRows)
      .finally(() => setLoading(false));
  useEffect(() => {
    void reload();
  }, []);
  return (
    <MarketingListPage
      title="Outreach"
      description="Track sponsor and partner conversations."
      rows={rows}
      loading={loading}
      editable={editable}
      fields={fields}
      empty={empty}
      columns={[
        { key: "company", label: "Company" },
        { key: "contact", label: "Contact" },
        { key: "stage", label: "Stage" },
        { key: "nextFollowUp", label: "Follow-up" },
        { key: "owner", label: "Owner" },
      ]}
      getSearchText={(r) => `${r.company} ${r.contact} ${r.email} ${r.owner}`}
      onSave={async (v, row) => {
        const input = v as unknown as OutreachInput;
        if (row) await updateOutreach(row.id, input);
        else await addOutreach(input);
        await reload();
      }}
      onDelete={async (row) => {
        await deleteOutreach(row.id);
        await reload();
      }}
    />
  );
}
