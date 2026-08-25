import { useEffect, useState } from "react";
import { getParts, type Part } from "../../lib/parts";
import PartFormModal from "../../components/PartFormModal";

type PartsPageProps = {
  page: string;
  onNavigate: (page: string) => void;
};

const CATEGORIES = [
  {
    key: "parts-active",
    label: "BOM",
    blurb:
      "Bill of materials — every part currently specified on the car, make and buy items alike.",
  },
  {
    key: "parts-pending",
    label: "Storage",
    blurb: "Active parts holding spare quantity on the shelf.",
  },
  {
    key: "parts-retired",
    label: "Decommissioned",
    blurb:
      "Parts whose status in Firestore has been set to anything other than Active.",
  },
];

function categoryFor(page: string) {
  return CATEGORIES.find((c) => c.key === page) ?? CATEGORIES[0];
}

export default function PartsPage({ page, onNavigate }: PartsPageProps) {
  const [parts, setParts] = useState<Part[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Part | null>(null);
  const [adding, setAdding] = useState(false);

  async function reload() {
    setParts(await getParts());
    setEditing(null);
    setAdding(false);
  }

  useEffect(() => {
    let cancelled = false;
    getParts()
      .then((result) => {
        if (cancelled) return;
        setParts(result);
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

  const activeParts = parts.filter((p) => p.status === "Active");
  const bom = activeParts;
  const storage = activeParts.filter((p) => p.qty_spares > 0);
  const decommissioned = parts.filter((p) => p.status !== "Active");

  const counts: Record<string, number> = {
    "parts-active": bom.length,
    "parts-pending": storage.length,
    "parts-retired": decommissioned.length,
  };

  const active = categoryFor(page);
  const visible =
    active.key === "parts-active"
      ? bom
      : active.key === "parts-pending"
        ? storage
        : decommissioned;
  const visibleTotal = visible.reduce(
    (total, part) => total + part.cost_eur_total,
    0,
  );

  if (loading) {
    return (
      <div className="max-w-full space-y-4">
        <h1 className="text-3xl font-bold">Parts</h1>
        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body">
            <span className="loading loading-spinner loading-md" />
            <p className="text-base-content/70">
              Loading parts from Firestore…
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-full space-y-4">
        <h1 className="text-3xl font-bold">Parts</h1>
        <div className="alert alert-error">
          <span>Failed to load parts: {error}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-full space-y-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex items-center gap-3">
          <h1 className="text-3xl font-bold">Parts</h1>
          <div className="badge badge-outline badge-warning">
            {parts.length} total
          </div>
        </div>
        <button
          className="btn btn-primary btn-sm"
          onClick={() => setAdding(true)}
        >
          Add part
        </button>
      </div>

      <div role="tablist" className="tabs tabs-box">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.key}
            role="tab"
            className={"tab " + (page === cat.key ? "tab-active" : "")}
            onClick={() => onNavigate(cat.key)}
          >
            {cat.label}
            <span className="ml-2 badge badge-sm badge-ghost">
              {counts[cat.key]}
            </span>
          </button>
        ))}
        <span className="ml-auto mr-3 self-center whitespace-nowrap font-mono text-sm font-semibold text-base-content/70">
          Total price: €{visibleTotal.toFixed(2)}
        </span>
      </div>

      <p className="max-w-2xl text-base-content/70">{active.blurb}</p>

      {visible.length === 0 ? (
        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body">
            <p className="text-base-content/60">No parts in this category.</p>
            {active.key === "parts-retired" && (
              <p className="text-sm text-base-content/50">
                To decommission a part, change its <code>status</code> field in
                Firestore from <code>Active</code> to anything else (e.g.{" "}
                <code>Decommissioned</code>).
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="card bg-base-100 border border-base-300 rounded-box overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table table-zebra">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Comments</th>
                  <th>System</th>
                  <th>Assembly</th>
                  <th className="text-right">Qty / car</th>
                  <th className="text-right">Unit cost</th>
                  <th>Make / Buy</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {visible.map((part) => (
                  <tr key={part.id}>
                    <td className="font-mono text-xs text-base-content/60">
                      {part.id}
                    </td>
                    <td className="font-medium">{part.displayName}</td>
                    <td className="max-w-[240px] text-sm text-base-content/60">
                      {part.comments || "—"}
                    </td>
                    <td>{part.system}</td>
                    <td className="text-sm text-base-content/70">
                      {part.assembly}
                    </td>
                    <td className="text-right font-mono">{part.qty_per_car}</td>
                    <td className="text-right font-mono">
                      €{part.cost_eur.toFixed(2)}
                    </td>
                    <td>
                      <span
                        className={
                          "badge badge-sm " +
                          (part.makebuy === "m"
                            ? "badge-primary"
                            : "badge-outline")
                        }
                      >
                        {part.makebuy === "m" ? "Make" : "Buy"}
                      </span>
                    </td>
                    <td>
                      <button
                        className="btn btn-ghost btn-xs"
                        onClick={() => setEditing(part)}
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {(editing || adding) && (
        <PartFormModal
          part={editing}
          existingIds={parts.map((p) => p.id)}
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
