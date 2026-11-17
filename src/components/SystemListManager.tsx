import { useState } from "react";
import { deleteSystem, type SystemDefinition } from "../lib/systems";
import SystemFormModal from "./SystemFormModal";

type Props = {
  /** Page key the list belongs to, e.g. "deps-dynamics". */
  department: string;
  systems: SystemDefinition[];
  /** Page refetches its systems list after any mutation. */
  onChanged: () => void;
};

export default function SystemListManager({
  department,
  systems,
  onChanged,
}: Props) {
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<SystemDefinition | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nextOrder =
    systems.length === 0
      ? 0
      : Math.max(...systems.map((system) => system.order)) + 1;

  async function remove(system: SystemDefinition) {
    if (
      !window.confirm(
        `Remove "${system.label}"? Its filed reports stay in Firestore but become invisible.`,
      )
    )
      return;
    setBusy(true);
    setError(null);
    try {
      await deleteSystem(system.code);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card bg-base-100 border border-base-300 rounded-box">
      <div className="card-body">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="card-title text-lg">
            System categories
            <span className="badge badge-ghost badge-sm">{systems.length}</span>
          </h2>
          <button
            className="btn btn-primary btn-sm"
            disabled={busy}
            onClick={() => setAdding(true)}
          >
            Add system
          </button>
        </div>
        {error && (
          <div className="alert alert-error mt-3 py-2 text-sm">
            <span>{error}</span>
          </div>
        )}
        {systems.length === 0 ? (
          <p className="mt-3 text-sm text-base-content/60">
            No systems defined yet — add the first one.
          </p>
        ) : (
          <div className="mt-3 space-y-2">
            {systems.map((system) => (
              <div
                className="flex flex-wrap items-center justify-between gap-3 rounded-box border border-base-300 bg-base-200/40 p-3"
                key={system.code}
              >
                <div className="min-w-0">
                  <div className="font-medium">{system.label}</div>
                  <div className="font-mono text-xs text-base-content/50">
                    {system.code}
                    {" · "}
                    {system.startDate || system.endDate
                      ? `${system.startDate || "…"} → ${system.endDate || "…"}`
                      : "No dates set"}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    className="btn btn-ghost btn-xs"
                    disabled={busy}
                    onClick={() => setEditing(system)}
                  >
                    Edit
                  </button>
                  <button
                    className="btn btn-ghost btn-xs text-error"
                    disabled={busy}
                    onClick={() => void remove(system)}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {(adding || editing) && (
        <SystemFormModal
          department={department}
          system={editing}
          nextOrder={nextOrder}
          onClose={() => {
            setAdding(false);
            setEditing(null);
          }}
          onSaved={() => {
            setAdding(false);
            setEditing(null);
            onChanged();
          }}
        />
      )}
    </div>
  );
}
