import { useEffect, useMemo, useState } from "react";
import MarketingListPage, { type MarketingField } from "./MarketingListPage";
import {
  addOutreach,
  deleteOutreach,
  findPotentialDuplicate,
  getOutreach,
  OUTREACH_OUTCOMES,
  OUTREACH_STAGES,
  updateOutreach,
  type OutreachInput,
  type OutreachItem,
} from "../../lib/outreach";
import { canEditMarketing } from "../../lib/auth";
import { useAuth } from "../../lib/authContext";
import { StageBadge, OutcomeBadge } from "../../components/outreachBadges";

const fields: readonly MarketingField[] = [
  { key: "company", label: "Company", required: true },
  { key: "stage", label: "Stage", type: "select", options: OUTREACH_STAGES },
  {
    key: "outcome",
    label: "Outcome",
    type: "select",
    options: OUTREACH_OUTCOMES,
  },
  { key: "level", label: "Level" },
  { key: "services", label: "Services", type: "textarea" },
  { key: "dateOfContact", label: "Date of contact", type: "date" },
  { key: "contact", label: "Contact name" },
  {
    key: "responsible",
    label: "Responsible",
    placeholder: "Who is currently in contact with them",
  },
  { key: "contacts", label: "Contacts", type: "textarea" },
  { key: "region", label: "Region" },
  { key: "category", label: "Category" },
  { key: "notes", label: "Notes", type: "textarea" },
];
const empty: Record<string, string | number> = {
  company: "",
  stage: "lead",
  outcome: "waiting",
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

  const stats = useMemo(() => {
    const total = rows.length;
    const sent = rows.filter((r) => r.stage !== "lead").length;
    const waiting = rows.filter(
      (r) => r.outcome === "waiting" && r.stage !== "lead",
    ).length;
    const signed = rows.filter((r) => r.outcome === "signed").length;
    const rejected = rows.filter((r) => r.outcome === "rejected").length;
    const ignored = rows.filter((r) => r.outcome === "ignored").length;
    const replied = signed + rejected;
    const successRate = replied > 0 ? Math.round((signed / replied) * 100) : 0;
    return {
      total,
      sent,
      waiting,
      signed,
      rejected,
      ignored,
      replied,
      successRate,
    };
  }, [rows]);

  const header = (
    <div className="card bg-base-100 border border-base-300 rounded-box">
      <div className="card-body">
        <div className="flex items-center gap-2 mb-2">
          <span className="eyebrow">Outreach funnel</span>
          <div className="badge badge-success badge-outline badge-sm">Live</div>
        </div>
        <div className="stats shadow">
          <div className="stat">
            <div className="stat-title">Total</div>
            <div className="stat-value">{loading ? "—" : stats.total}</div>
            <div className="stat-desc">Leads on record</div>
          </div>
          <div className="stat">
            <div className="stat-title">Sent</div>
            <div className="stat-value">{loading ? "—" : stats.sent}</div>
            <div className="stat-desc">Reached out</div>
          </div>
          <div className="stat">
            <div className="stat-title">Waiting</div>
            <div className="stat-value">{loading ? "—" : stats.waiting}</div>
            <div className="stat-desc">No reply yet</div>
          </div>
          <div className="stat">
            <div className="stat-title">Answered</div>
            <div className="stat-value">{loading ? "—" : stats.replied}</div>
            <div className="stat-desc">
              {stats.signed} signed · {stats.rejected} rejected
            </div>
          </div>
          <div className="stat">
            <div className="stat-title">Ignored</div>
            <div className="stat-value">{loading ? "—" : stats.ignored}</div>
            <div className="stat-desc">No response</div>
          </div>
          <div className="stat">
            <div className="stat-title">Success rate</div>
            <div className="stat-value">
              {loading ? "—" : stats.successRate + "%"}
            </div>
            <div className="stat-desc">Signed ÷ answered</div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <MarketingListPage
      title="Outreach"
      description="Track sponsor and partner conversations."
      rows={rows}
      loading={loading}
      editable={editable}
      fields={fields}
      empty={empty}
      header={header}
      columns={[
        { key: "company", label: "Company" },
        { key: "dateOfContact", label: "Contact date" },
        { key: "stage", label: "Stage" },
        { key: "outcome", label: "Outcome" },
        { key: "services", label: "Services" },
        { key: "contact", label: "Contact name" },
        { key: "responsible", label: "Responsible" },
        { key: "region", label: "Region" },
        { key: "category", label: "Category" },
        { key: "notes", label: "Notes" },
      ]}
      defaultSort={{ key: "dateOfContact", dir: "desc" }}
      checkDuplicate={(v) =>
        findPotentialDuplicate(rows, String(v.company ?? ""))
      }
      getSearchText={(r) =>
        `${r.company} ${r.contact} ${r.responsible} ${r.region} ${r.category} ${r.services}`
      }
      formatCell={(r, key) =>
        key === "stage" ? (
          <StageBadge stage={r.stage} />
        ) : key === "outcome" ? (
          <OutcomeBadge outcome={r.outcome} stage={r.stage} />
        ) : key === "dateOfContact" ? (
          r.dateOfContact || "—"
        ) : (
          String((r as unknown as Record<string, unknown>)[key] ?? "—")
        )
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
