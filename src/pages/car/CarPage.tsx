import { useEffect, useMemo, useState } from "react";
import { getParts, type Part } from "../../lib/parts";
import { getSystemStatuses, type SystemStatus } from "../../lib/systemStatus";
import SystemCompletionCard from "../../components/SystemCompletionCard";

const carImageUrl = "/car.png";

export default function CarPage() {
  const [parts, setParts] = useState<Part[]>([]);
  const [statuses, setStatuses] = useState<Map<string, SystemStatus>>(
    new Map(),
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getParts(), getSystemStatuses()])
      .then(([partDocs, statusMap]) => {
        if (cancelled) return;
        setParts(partDocs);
        setStatuses(statusMap);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : String(err));
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const overview = useMemo(() => {
    const active = parts.filter((p) => p.status === "Active");
    const decommissioned = parts.length - active.length;
    const units = active.reduce((acc, p) => acc + p.qty_per_car, 0);
    const cost = active.reduce((acc, p) => acc + p.cost_eur_total, 0);
    const costed = active.filter((p) => p.cost_eur > 0).length;
    const madeCount = active.filter((p) => p.makebuy === "m").length;
    const buyCount = active.length - madeCount;
    const topCost = active
      .map((part) => ({ part, total: part.qty_per_car * part.cost_eur }))
      .filter((entry) => entry.total > 0)
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);
    // Derive the system list from the parts themselves — no hardcoded names.
    const systemMap = new Map<string, string>();
    for (const p of active) {
      if (p.system_code && !systemMap.has(p.system_code)) {
        systemMap.set(p.system_code, p.system || p.system_code);
      }
    }
    const systems = [...systemMap.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([code, label]) => ({ code, label }));
    return {
      active,
      decommissioned,
      units,
      cost,
      costedPct:
        active.length === 0 ? 0 : Math.round((costed / active.length) * 100),
      madeCount,
      buyCount,
      topCost,
      systems,
    };
  }, [parts]);

  if (loading) {
    return (
      <div className="max-w-full space-y-4">
        <div>
          <h1 className="text-3xl font-bold">Current Car</h1>
          <p className="text-sm italic text-base-content/50">
            FS26 design, make-vs-buy, and cost drivers.
          </p>
        </div>
        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body">
            <span className="loading loading-spinner loading-md" />
            <p className="text-base-content/70">Loading car overview…</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-full space-y-4">
        <div>
          <h1 className="text-3xl font-bold">Current Car</h1>
          <p className="text-sm italic text-base-content/50">
            FS26 design, make-vs-buy, and cost drivers.
          </p>
        </div>
        <div className="alert alert-error">
          <span>Failed to load data: {error}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-full space-y-6">
      <div className="flex items-center gap-3">
        <div>
          <h1 className="text-3xl font-bold">Current Car</h1>
          <p className="text-sm italic text-base-content/50">
            Quick overview of the car's state: department-reported completion
            per system, plus BOM size and cost from Firestore.
          </p>
        </div>
        <div className="badge badge-outline badge-success">Live build</div>
        {overview.decommissioned > 0 && (
          <div className="badge badge-outline badge-neutral">
            {overview.decommissioned} decommissioned
          </div>
        )}
      </div>

      {/* Hero: image + headline stats */}
      <div className="card bg-base-100 border border-base-300 rounded-box overflow-hidden">
        <div className="card-body p-0">
          <div className="grid gap-0 xl:grid-cols-[1.5fr_1fr]">
            <div className="relative min-h-[320px] corner-frame">
              <img
                src={carImageUrl}
                alt="Side profile of a coupe racing car"
                className="absolute inset-0 h-full w-full object-cover object-center"
              />
              <div className="absolute inset-0" />
              <div className="absolute bottom-3 left-3 z-[2] bg-panel/85 backdrop-blur-sm px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-base-100/90">
                E-125 · €{overview.cost.toFixed(0)} est
              </div>
            </div>

            <div className="p-6 lg:p-8">
              <div className="mb-4 flex items-center gap-2">
                <span className="text-xs font-mono uppercase tracking-[0.2em] text-base-content/50">
                  Build snapshot
                </span>
                <div className="badge badge-success badge-outline badge-sm">
                  Active
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="stat bg-base-200/40 border border-base-300 rounded-box p-4">
                  <div className="stat-title">Part lines</div>
                  <div className="stat-value text-2xl">
                    {overview.active.length}
                  </div>
                  <div className="stat-desc">Unique BOM entries</div>
                </div>
                <div className="stat bg-base-200/40 border border-base-300 rounded-box p-4">
                  <div className="stat-title">Units on car</div>
                  <div className="stat-value text-2xl">{overview.units}</div>
                  <div className="stat-desc">Sum of quantities</div>
                </div>
                <div className="stat bg-base-200/40 border border-base-300 rounded-box p-4">
                  <div className="stat-title">Estimated cost</div>
                  <div className="stat-value text-2xl">
                    €{overview.cost.toFixed(0)}
                  </div>
                  <div className="stat-desc">Total BOM cost</div>
                </div>
                <div className="stat bg-base-200/40 border border-base-300 rounded-box p-4">
                  <div className="stat-title">Costing progress</div>
                  <div className="stat-value text-2xl">
                    {overview.costedPct}%
                  </div>
                  <div className="stat-desc">Part lines with unit cost</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_0.6fr]">
        {/* Department-reported completion */}
        <SystemCompletionCard
          systems={overview.systems}
          statuses={statuses}
          readOnly
        />

        <div className="space-y-6">
          {/* Make vs Buy */}
          <div className="card bg-base-100 border border-base-300 rounded-box">
            <div className="card-body">
              <h2 className="card-title text-lg">Make vs buy</h2>

              {/* Labels above the bars */}
              <div className="mt-3 flex items-end justify-between">
                <div>
                  <div className="eyebrow">Make</div>
                  <div className="font-display text-2xl leading-none text-primary">
                    {overview.madeCount}
                  </div>
                </div>
                <div className="text-right">
                  <div className="eyebrow">Buy</div>
                  <div className="font-display text-2xl leading-none text-base-content">
                    {overview.buyCount}
                  </div>
                </div>
              </div>

              {/* Two bars fighting for the same track, coming from opposite edges */}
              <div className="relative mt-2 h-4 overflow-hidden rounded-full bg-base-200">
                <div
                  className="absolute inset-y-0 left-0 bg-primary"
                  style={{
                    width: `${overview.active.length === 0 ? 0 : (overview.madeCount / overview.active.length) * 100}%`,
                  }}
                />
                <div
                  className="absolute inset-y-0 right-0 bg-base-300"
                  style={{
                    width: `${overview.active.length === 0 ? 0 : (overview.buyCount / overview.active.length) * 100}%`,
                  }}
                />
                {/* collision line where the two meet */}
                <div
                  className="absolute inset-y-0 w-px bg-base-content/40"
                  style={{
                    left: `${overview.active.length === 0 ? 0 : (overview.madeCount / overview.active.length) * 100}%`,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Top cost drivers */}
          <div className="card bg-base-100 border border-base-300 rounded-box">
            <div className="card-body">
              <h2 className="card-title text-lg">Top cost drivers</h2>
              <ul className="mt-3 space-y-2">
                {overview.topCost.map(({ part, total }) => (
                  <li
                    key={part.id}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="badge badge-ghost badge-xs shrink-0">
                          {part.system}
                        </span>
                        <span className="truncate font-medium">
                          {part.displayName}
                        </span>
                      </div>
                      <div className="font-mono text-[11px] text-base-content/50">
                        {part.id} · {part.qty_per_car} × €
                        {part.cost_eur.toFixed(2)}
                      </div>
                    </div>
                    <div className="font-mono whitespace-nowrap">
                      €{total.toFixed(2)}
                    </div>
                  </li>
                ))}
                {overview.topCost.length === 0 && (
                  <li className="text-sm text-base-content/60">
                    No costed parts yet.
                  </li>
                )}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
