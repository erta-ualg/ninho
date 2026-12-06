import { useEffect, useMemo, useState } from "react";
import { getSponsors, type Sponsor } from "../../lib/sponsors";
import SponsorFormModal from "../../components/SponsorFormModal";
import { TierBadge, StatusBadge } from "../../components/sponsorBadges";
import { canEditMarketing } from "../../lib/auth";
import { useAuth } from "../../lib/authContext";

type Props = { onNavigate: (page: string) => void };

export default function SponsorsOverviewPage({ onNavigate }: Props) {
  const auth = useAuth();
  const editable =
    auth.state === "authorized" && canEditMarketing(auth.profile.department);
  const [sponsors, setSponsors] = useState<Sponsor[]>([]);
  const [loading, setLoading] = useState(true);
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

  const stats = useMemo(() => {
    const active = sponsors.filter((s) => s.status === "active");
    const committed = sponsors.reduce((a, s) => a + s.committed, 0);
    const pending = sponsors.filter(
      (s) => s.status === "pending" || s.status === "lead",
    );
    return {
      total: sponsors.length,
      active: active.length,
      committed,
      pending: pending.length,
    };
  }, [sponsors]);

  const recent = useMemo(
    () =>
      [...sponsors]
        .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
        .slice(0, 6),
    [sponsors],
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
            <h1 className="text-3xl font-semibold">Sponsors</h1>
            <p className="text-sm italic text-base-content/50">
              Partners, budget, and sponsor tools.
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

      <div className="card bg-base-100 border border-base-300 rounded-box">
        <div className="card-body">
          <div className="flex items-center gap-2 mb-2">
            <span className="eyebrow">Overview</span>
            <div className="badge badge-success badge-outline badge-sm">
              Live
            </div>
          </div>
          <div className="stats shadow">
            <div className="stat">
              <div className="stat-title">Sponsors</div>
              <div className="stat-value">{loading ? "—" : stats.total}</div>
              <div className="stat-desc">Total on record</div>
            </div>
            <div className="stat">
              <div className="stat-title">Active</div>
              <div className="stat-value">{loading ? "—" : stats.active}</div>
              <div className="stat-desc">Partnering now</div>
            </div>
            <div className="stat">
              <div className="stat-title">Budget</div>
              <div className="stat-value">
                {loading ? "—" : "€" + stats.committed.toFixed(0)}
              </div>
              <div className="stat-desc">Across all partners</div>
            </div>
            <div className="stat">
              <div className="stat-title">Open</div>
              <div className="stat-value">{loading ? "—" : stats.pending}</div>
              <div className="stat-desc">Leads & pending</div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        {/* Recently updated */}
        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body">
            <h2 className="card-title text-lg">Recently updated</h2>
            {recent.length === 0 ? (
              <p className="mt-3 text-sm text-base-content/60">
                No sponsors yet — add your first one.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {recent.map((s) => (
                  <li key={s.id}>
                    <button
                      className="flex w-full items-center justify-between gap-3 rounded-box border border-base-300 bg-base-200/40 p-3 text-left transition-colors hover:bg-base-200"
                      onClick={() => editable && setEditing(s)}
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium">
                          {s.name}
                        </div>
                        <div className="text-xs text-base-content/50">
                          {s.industry || s.contactName || "No details"}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <TierBadge tier={s.tier} />
                        <StatusBadge status={s.status} />
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Quick nav */}
        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body">
            <h2 className="card-title text-lg">Sponsor tools</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <button
                className="flex flex-col gap-1 rounded-box border border-base-300 px-4 py-3 text-left transition-colors hover:bg-base-200"
                onClick={() => onNavigate("sponsors-roster")}
              >
                <span className="text-sm font-medium">Active</span>
                <span className="text-xs text-base-content/50">
                  Full directory, sortable
                </span>
              </button>
            </div>
            <p className="mt-4 text-xs text-base-content/50">
              {editable
                ? "Click any sponsor card to view details, edit info, or add notes."
                : "Sponsor details are view-only outside Marketing, Management, and Software."}
            </p>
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
