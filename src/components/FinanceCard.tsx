import { useEffect, useMemo, useState } from "react";
import {
  deleteBudgetEntry,
  getBudgetEntries,
  type BudgetEntry,
} from "../lib/finance";
import type { Sponsor } from "../lib/sponsors";
import type { Part } from "../lib/parts";
import BudgetEntryFormModal from "./BudgetEntryFormModal";
import { SortableTh } from "./SortableTh";
import { useSort } from "../lib/useSort";

type Props = {
  sponsors: Sponsor[];
  parts: Part[];
  loadingContext: boolean;
  canEdit: boolean;
  username: string;
};

function eur(value: number): string {
  return `€${value.toFixed(0)}`;
}

export default function FinanceCard({
  sponsors,
  parts,
  loadingContext,
  canEdit,
  username,
}: Props) {
  const [entries, setEntries] = useState<BudgetEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<BudgetEntry | null>(null);

  async function reload() {
    setEntries(await getBudgetEntries());
    setLoading(false);
    setAdding(false);
    setEditing(null);
  }

  useEffect(() => {
    void reload();
  }, []);

  const summary = useMemo(() => {
    const confirmedIncome = sponsors
      .filter((s) => s.status === "active")
      .reduce((sum, s) => sum + s.committed, 0);
    const pipelineIncome = sponsors
      .filter((s) => s.status === "pending")
      .reduce((sum, s) => sum + s.committed, 0);
    const bomCost = parts
      .filter((p) => p.status === "Active")
      .reduce((sum, p) => sum + p.cost_eur_total, 0);
    const manualIncome = entries
      .filter((e) => e.type === "income")
      .reduce((sum, e) => sum + e.amount, 0);
    const manualExpenses = entries
      .filter((e) => e.type === "expense")
      .reduce((sum, e) => sum + e.amount, 0);
    const net = confirmedIncome + manualIncome - bomCost - manualExpenses;
    return {
      confirmedIncome,
      pipelineIncome,
      bomCost,
      manualIncome,
      manualExpenses,
      net,
    };
  }, [sponsors, parts, entries]);

  const { sorted, sortKey, sortDir, toggleSort } = useSort<BudgetEntry>(
    entries,
    (entry, key) => entry[key as keyof BudgetEntry],
  );

  async function remove(entry: BudgetEntry) {
    if (!window.confirm(`Delete "${entry.description}"?`)) return;
    await deleteBudgetEntry(entry.id);
    await reload();
  }

  const busy = loading || loadingContext;

  return (
    <div className="card bg-base-100 border border-base-300 rounded-box">
      <div className="card-body">
        <div className="flex items-center gap-2 mb-2">
          <span className="eyebrow">Finance</span>
          <div className="badge badge-success badge-outline badge-sm">Live</div>
        </div>

        <div className="stats stats-vertical shadow sm:stats-horizontal">
          <div className="stat">
            <div className="stat-title">Confirmed income</div>
            <div className="stat-value text-success">
              {busy ? "—" : eur(summary.confirmedIncome)}
            </div>
            <div className="stat-desc">Active sponsors</div>
          </div>
          <div className="stat">
            <div className="stat-title">Pipeline</div>
            <div className="stat-value">
              {busy ? "—" : eur(summary.pipelineIncome)}
            </div>
            <div className="stat-desc">Pending sponsors</div>
          </div>
          <div className="stat">
            <div className="stat-title">Car build cost</div>
            <div className="stat-value text-error">
              {busy ? "—" : eur(summary.bomCost)}
            </div>
            <div className="stat-desc">Active BOM total</div>
          </div>
          <div className="stat">
            <div className="stat-title">Net position</div>
            <div
              className={
                "stat-value " +
                (summary.net >= 0 ? "text-success" : "text-error")
              }
            >
              {busy ? "—" : eur(summary.net)}
            </div>
            <div className="stat-desc">
              {busy
                ? " "
                : `+${eur(summary.manualIncome)} / -${eur(summary.manualExpenses)} ledger`}
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 flex-wrap">
          <h3 className="font-semibold text-sm text-base-content/70">
            Ledger — income &amp; expenses not covered above
          </h3>
          {canEdit && (
            <button
              className="btn btn-primary btn-sm"
              onClick={() => setAdding(true)}
            >
              Add entry
            </button>
          )}
        </div>

        <div className="mt-2 overflow-x-auto">
          <table className="table table-zebra table-sm">
            <thead>
              <tr>
                <SortableTh
                  label="Date"
                  sortKey="date"
                  activeKey={sortKey}
                  direction={sortDir}
                  onSort={toggleSort}
                />
                <SortableTh
                  label="Type"
                  sortKey="type"
                  activeKey={sortKey}
                  direction={sortDir}
                  onSort={toggleSort}
                />
                <SortableTh
                  label="Category"
                  sortKey="category"
                  activeKey={sortKey}
                  direction={sortDir}
                  onSort={toggleSort}
                />
                <SortableTh
                  label="Description"
                  sortKey="description"
                  activeKey={sortKey}
                  direction={sortDir}
                  onSort={toggleSort}
                />
                <SortableTh
                  label="Amount"
                  sortKey="amount"
                  activeKey={sortKey}
                  direction={sortDir}
                  onSort={toggleSort}
                  className="text-right"
                />
                {canEdit && <th />}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={canEdit ? 6 : 5}
                    className="text-center text-base-content/50"
                  >
                    Loading…
                  </td>
                </tr>
              ) : sorted.length === 0 ? (
                <tr>
                  <td
                    colSpan={canEdit ? 6 : 5}
                    className="text-center text-base-content/50"
                  >
                    No ledger entries yet.
                  </td>
                </tr>
              ) : (
                sorted.map((entry) => (
                  <tr key={entry.id}>
                    <td className="whitespace-nowrap">{entry.date || "—"}</td>
                    <td>
                      <span
                        className={
                          "badge badge-sm " +
                          (entry.type === "income"
                            ? "badge-success"
                            : "badge-error")
                        }
                      >
                        {entry.type === "income" ? "Income" : "Expense"}
                      </span>
                    </td>
                    <td className="text-sm text-base-content/60">
                      {entry.category}
                    </td>
                    <td>{entry.description}</td>
                    <td
                      className={
                        "text-right font-mono " +
                        (entry.type === "income"
                          ? "text-success"
                          : "text-error")
                      }
                    >
                      {entry.type === "income" ? "+" : "-"}€
                      {entry.amount.toFixed(2)}
                    </td>
                    {canEdit && (
                      <td className="whitespace-nowrap text-right">
                        <button
                          className="btn btn-ghost btn-xs"
                          onClick={() => setEditing(entry)}
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-ghost btn-xs text-error"
                          onClick={() => void remove(entry)}
                        >
                          Delete
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {(adding || editing) && (
        <BudgetEntryFormModal
          entry={editing}
          addedBy={username}
          onClose={() => {
            setAdding(false);
            setEditing(null);
          }}
          onSaved={reload}
        />
      )}
    </div>
  );
}
