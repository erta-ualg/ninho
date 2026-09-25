import { useEffect, useState } from "react";
import {
  addComplianceItem,
  COMPLIANCE_CATEGORIES,
  deleteComplianceItem,
  getComplianceItems,
  setComplianceItemCompleted,
  type ComplianceItem,
} from "../lib/compliance";

type Props = {
  canManage: boolean;
  username: string;
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function isOverdue(item: ComplianceItem): boolean {
  return !item.completed && item.dueDate !== "" && item.dueDate < todayIso();
}

export default function ComplianceCard({ canManage, username }: Props) {
  const [items, setItems] = useState<ComplianceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState("");
  const [category, setCategory] = useState<string>(COMPLIANCE_CATEGORIES[0]);
  const [dueDate, setDueDate] = useState(todayIso);
  const [busy, setBusy] = useState(false);

  async function reload() {
    setItems(await getComplianceItems());
    setLoading(false);
  }

  useEffect(() => {
    void reload();
  }, []);

  const open = items.filter((i) => !i.completed).length;
  const overdue = items.filter(isOverdue).length;

  async function handleAdd() {
    if (!canManage || draft.trim() === "" || !dueDate || busy) return;
    setBusy(true);
    try {
      await addComplianceItem(draft.trim(), category, dueDate, username);
      setDraft("");
      await reload();
    } finally {
      setBusy(false);
    }
  }

  async function handleToggle(item: ComplianceItem) {
    if (!canManage || busy) return;
    setBusy(true);
    try {
      await setComplianceItemCompleted(item.id, !item.completed);
      await reload();
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: string) {
    if (!canManage || busy) return;
    setBusy(true);
    try {
      await deleteComplianceItem(id);
      await reload();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card bg-base-100 border border-base-300 rounded-box">
      <div className="card-body">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h2 className="card-title text-lg">Compliance</h2>
          <div className="flex items-center gap-2">
            {overdue > 0 && (
              <span className="badge badge-error badge-sm">
                {overdue} overdue
              </span>
            )}
            <span className="badge badge-ghost">
              {loading ? "—" : `${open} open`}
            </span>
          </div>
        </div>
        <p className="text-sm text-base-content/60">
          FSG rulebook submissions and administrative deadlines.
        </p>

        {canManage && (
          <div className="mt-2 space-y-2">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void handleAdd();
              }}
              placeholder="Add a requirement…"
              className="input input-bordered input-sm w-full"
            />
            <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
              <select
                className="select select-bordered select-sm"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {COMPLIANCE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="date"
                className="input input-bordered input-sm"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                aria-label="Requirement due date"
              />
              <button
                className="btn btn-primary btn-sm"
                onClick={() => void handleAdd()}
                disabled={draft.trim() === "" || !dueDate || busy}
              >
                Add
              </button>
            </div>
          </div>
        )}

        <div className="mt-2 space-y-2">
          {loading ? (
            <p className="text-sm text-base-content/50">Loading…</p>
          ) : items.length === 0 ? (
            <p className="text-sm text-base-content/50">
              No compliance items yet.
            </p>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3 rounded-box border border-base-300 bg-base-200/40 px-3 py-2"
              >
                <input
                  type="checkbox"
                  className="checkbox checkbox-sm"
                  checked={item.completed}
                  disabled={!canManage}
                  onChange={() => void handleToggle(item)}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <div
                      className={
                        "text-sm " +
                        (item.completed
                          ? "text-base-content/40 line-through"
                          : "")
                      }
                    >
                      {item.title}
                    </div>
                    <span className="badge badge-ghost badge-xs">
                      {item.category}
                    </span>
                  </div>
                  <div
                    className={
                      "text-[11px] " +
                      (isOverdue(item) ? "text-error" : "text-base-content/40")
                    }
                  >
                    Due {item.dueDate || "—"}
                    {isOverdue(item) ? " · overdue" : ""}
                    {item.completed && item.completedAt
                      ? ` · done ${item.completedAt.toLocaleDateString()}`
                      : ""}
                  </div>
                </div>
                {canManage && (
                  <button
                    className="btn btn-ghost btn-xs text-base-content/50"
                    onClick={() => void handleDelete(item.id)}
                    title="Delete item"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M3 6h18" />
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                    </svg>
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
