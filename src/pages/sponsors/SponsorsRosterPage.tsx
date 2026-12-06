import { useEffect, useMemo, useState } from "react";
import {
  getSponsors,
  SPONSOR_STATUSES,
  SPONSOR_TIERS,
  type Sponsor,
} from "../../lib/sponsors";
import SponsorFormModal from "../../components/SponsorFormModal";
import { TierBadge, StatusBadge } from "../../components/sponsorBadges";
import { SortableTh } from "../../components/SortableTh";
import { useSort } from "../../lib/useSort";
import { canEditMarketing } from "../../lib/auth";
import { useAuth } from "../../lib/authContext";

const TIER_RANK = new Map(SPONSOR_TIERS.map((t, i) => [t.value, i]));
const STATUS_RANK = new Map(SPONSOR_STATUSES.map((s, i) => [s.value, i]));

export default function SponsorsRosterPage() {
  const auth = useAuth();
  const editable =
    auth.state === "authorized" && canEditMarketing(auth.profile.department);
  const [sponsors, setSponsors] = useState<Sponsor[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Sponsor | null>(null);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getSponsors()
      .then((list) => {
        if (cancelled) return;
        setSponsors(list);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sponsors;
    return sponsors.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.industry.toLowerCase().includes(q) ||
        s.contactName.toLowerCase().includes(q),
    );
  }, [sponsors, query]);

  const { sorted, sortKey, sortDir, toggleSort } = useSort<Sponsor>(
    filtered,
    (s, key) => {
      if (key === "tier") return TIER_RANK.get(s.tier) ?? 0;
      if (key === "status") return STATUS_RANK.get(s.status) ?? 0;
      return s[key as keyof Sponsor];
    },
  );

  async function reload() {
    setSponsors(await getSponsors());
    setEditing(null);
    setAdding(false);
  }

  return (
    <div className="max-w-full space-y-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex items-center gap-3">
          <div className="hazard-stripes h-6 w-10 shrink-0" aria-hidden />
          <div>
            <h1 className="text-3xl font-semibold">Active sponsors</h1>
            <p className="text-sm italic text-base-content/50">
              Full directory of sponsors and their details.
            </p>
          </div>
        </div>
        {editable && (
          <button
            className="btn btn-primary btn-sm"
            onClick={() => setAdding(true)}
          >
            Add sponsor
          </button>
        )}
      </div>

      <div className="card bg-base-100 border border-base-300 rounded-box overflow-hidden">
        <div className="card-body">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <h2 className="card-title text-lg">All sponsors</h2>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, industry, contact…"
              className="input input-bordered input-sm w-full max-w-xs"
            />
          </div>

          <div className="mt-3 overflow-x-auto">
            <table className="table table-zebra table-sm">
              <thead>
                <tr>
                  <SortableTh
                    label="Name"
                    sortKey="name"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={toggleSort}
                  />
                  <SortableTh
                    label="Tier"
                    sortKey="tier"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={toggleSort}
                  />
                  <SortableTh
                    label="Status"
                    sortKey="status"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={toggleSort}
                  />
                  <SortableTh
                    label="Industry"
                    sortKey="industry"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={toggleSort}
                  />
                  <SortableTh
                    label="Contact"
                    sortKey="contactName"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={toggleSort}
                  />
                  <th>Contribution</th>
                  <SortableTh
                    label="Partnership"
                    sortKey="partnershipStart"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={toggleSort}
                  />
                  <SortableTh
                    label="Responsible"
                    sortKey="responsible"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={toggleSort}
                  />
                  <SortableTh
                    label="Last IG post"
                    sortKey="lastInstagramPost"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={toggleSort}
                  />
                  <SortableTh
                    label="Last LinkedIn post"
                    sortKey="lastLinkedinPost"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={toggleSort}
                  />
                  <SortableTh
                    label="Budget"
                    sortKey="committed"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={toggleSort}
                    className="text-right"
                  />
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan={12}
                      className="text-center text-base-content/50"
                    >
                      Loading…
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={12}
                      className="text-center text-base-content/50"
                    >
                      No sponsors found.
                    </td>
                  </tr>
                ) : (
                  sorted.map((s) => (
                    <tr key={s.id}>
                      <td className="font-medium">{s.name}</td>
                      <td>
                        <TierBadge tier={s.tier} />
                      </td>
                      <td>
                        <StatusBadge status={s.status} />
                      </td>
                      <td className="text-sm text-base-content/60">
                        {s.industry || "—"}
                      </td>
                      <td className="text-sm text-base-content/60">
                        {s.contactName || s.contactEmail || "—"}
                      </td>
                      <td className="max-w-[240px] text-sm text-base-content/60">
                        {s.contribution || "—"}
                      </td>
                      <td className="whitespace-nowrap text-sm text-base-content/60">
                        {s.partnershipStart || s.partnershipEnd
                          ? `${s.partnershipStart || "—"} → ${s.partnershipEnd || "ongoing"}`
                          : "—"}
                      </td>
                      <td className="text-sm text-base-content/60">
                        {s.responsible || "—"}
                      </td>
                      <td className="whitespace-nowrap text-sm text-base-content/60">
                        {s.lastInstagramPost || "—"}
                      </td>
                      <td className="whitespace-nowrap text-sm text-base-content/60">
                        {s.lastLinkedinPost || "—"}
                      </td>
                      <td className="text-right font-mono">
                        €{s.committed.toFixed(0)}
                      </td>
                      <td>
                        {editable && (
                          <button
                            className="btn btn-ghost btn-xs"
                            onClick={() => setEditing(s)}
                          >
                            Edit
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {(editing || adding) && (
        <SponsorFormModal
          sponsor={editing}
          onClose={() => {
            setEditing(null);
            setAdding(false);
          }}
          onSaved={reload}
        />
      )}
    </div>
  );
}
