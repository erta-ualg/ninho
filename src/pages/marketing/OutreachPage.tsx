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
  { key: "stage", label: "Stage", type: "select", options: OUTREACH_STAGES },
  { key: "level", label: "Level" },
  { key: "services", label: "Services", type: "textarea" },
  { key: "dateOfContact", label: "Date of contact", type: "date" },
  { key: "contact", label: "Contact name" },
  { key: "responsible", label: "Responsible" },
  { key: "contacts", label: "Contacts", type: "textarea" },
  { key: "region", label: "Region" },
  { key: "category", label: "Category" },
  { key: "notes", label: "Notes", type: "textarea" },
];
const empty: Record<string, string | number> = {
  company: "",
  stage: "lead",
  level: "",
  services: "",
  dateOfContact: "",
  contact: "",
  responsible: "",
  contacts: "",
  notes: "",
  region: "",
  category: "",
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
        { key: "stage", label: "Stage" },
        { key: "services", label: "Services" },
        { key: "contact", label: "Contact name" },
        { key: "responsible", label: "Responsible" },
        { key: "region", label: "Region" },
        { key: "category", label: "Category" },
        { key: "notes", label: "Notes" },
      ]}
      getSearchText={(r) =>
        `${r.company} ${r.contact} ${r.responsible} ${r.region} ${r.category} ${r.services}`
      }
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
