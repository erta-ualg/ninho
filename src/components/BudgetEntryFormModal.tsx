import { useState } from "react";
import { createPortal } from "react-dom";
import {
  addBudgetEntry,
  BUDGET_CATEGORIES,
  updateBudgetEntry,
  type BudgetEntry,
  type BudgetEntryInput,
  type BudgetEntryType,
} from "../lib/finance";

type Props = {
  entry: BudgetEntry | null;
  addedBy: string;
  onClose: () => void;
  onSaved: () => void;
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

const empty: BudgetEntryInput = {
  type: "income",
  category: BUDGET_CATEGORIES[0],
  description: "",
  amount: 0,
  date: todayIso(),
};

export default function BudgetEntryFormModal({
  entry,
  addedBy,
  onClose,
  onSaved,
}: Props) {
  const [form, setForm] = useState<BudgetEntryInput>(
    entry
      ? {
          type: entry.type,
          category: entry.category,
          description: entry.description,
          amount: entry.amount,
          date: entry.date,
        }
      : empty,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof BudgetEntryInput>(
    key: K,
    value: BudgetEntryInput[K],
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function save() {
    if (!form.description.trim() || !form.date || saving) return;
    setSaving(true);
    setError(null);
    try {
      if (entry) await updateBudgetEntry(entry.id, form);
      else await addBudgetEntry(form, addedBy);
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  }

  return createPortal(
    <div className="modal modal-open" data-theme="meganinho">
      <div className="modal-box text-base-content">
        <h3 className="text-lg font-bold">
          {entry ? "Edit ledger entry" : "New ledger entry"}
        </h3>
        <div className="space-y-4 py-4">
          <div>
            <label className="label pb-1 text-sm">Type *</label>
            <div className="join w-full">
              {(["income", "expense"] as BudgetEntryType[]).map((type) => (
                <button
                  key={type}
                  type="button"
                  className={
                    "join-item btn btn-sm flex-1 " +
                    (form.type === type ? "btn-active" : "btn-outline")
                  }
                  onClick={() => set("type", type)}
                >
                  {type === "income" ? "Income" : "Expense"}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="label pb-1 text-sm">Category</label>
            <select
              className="select select-bordered select-sm w-full"
              value={form.category}
              onChange={(e) => set("category", e.target.value)}
            >
              {BUDGET_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label pb-1 text-sm">Description *</label>
            <input
              className="input input-bordered input-sm w-full"
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              placeholder="Team polos batch #2"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label pb-1 text-sm">Amount (€) *</label>
              <input
                type="number"
                step="0.01"
                className="input input-bordered input-sm w-full"
                value={form.amount}
                onChange={(e) => set("amount", Number(e.target.value))}
              />
            </div>
            <div>
              <label className="label pb-1 text-sm">Date *</label>
              <input
                type="date"
                className="input input-bordered input-sm w-full"
                value={form.date}
                onChange={(e) => set("date", e.target.value)}
              />
            </div>
          </div>
          {error && (
            <div className="alert alert-error py-2 text-sm">
              <span>{error}</span>
            </div>
          )}
        </div>
        <div className="modal-action">
          <button className="btn btn-ghost" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button
            className="btn btn-primary"
            onClick={() => void save()}
            disabled={!form.description.trim() || !form.date || saving}
          >
            {saving && <span className="loading loading-spinner loading-xs" />}
            Save
          </button>
        </div>
      </div>
      <div className="modal-backdrop" onClick={onClose} />
    </div>,
    document.body,
  );
}
