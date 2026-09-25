import { useEffect, useState } from "react";
import {
  addMilestone,
  deleteMilestone,
  getMilestones,
  setMilestoneCompleted,
  type Milestone,
} from "../lib/milestones";

type Props = {
  canManage: boolean;
  username: string;
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function isOverdue(milestone: Milestone): boolean {
  return (
    !milestone.completed &&
    milestone.dueDate !== "" &&
    milestone.dueDate < todayIso()
  );
}

export default function MilestonesCard({ canManage, username }: Props) {
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState("");
  const [dueDate, setDueDate] = useState(todayIso);
  const [busy, setBusy] = useState(false);

  async function reload() {
    setMilestones(await getMilestones());
    setLoading(false);
  }

  useEffect(() => {
    void reload();
  }, []);

  const open = milestones.filter((m) => !m.completed).length;
  const overdue = milestones.filter(isOverdue).length;

  async function handleAdd() {
    if (!canManage || draft.trim() === "" || !dueDate || busy) return;
    setBusy(true);
    try {
      await addMilestone(draft.trim(), dueDate, username);
      setDraft("");
      await reload();
    } finally {
      setBusy(false);
    }
  }

  async function handleToggle(milestone: Milestone) {
    if (!canManage || busy) return;
    setBusy(true);
    try {
      await setMilestoneCompleted(milestone.id, !milestone.completed);
      await reload();
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: string) {
    if (!canManage || busy) return;
    setBusy(true);
    try {
      await deleteMilestone(id);
      await reload();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card bg-base-100 border border-base-300 rounded-box">
      <div className="card-body">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h2 className="card-title text-lg">Milestones</h2>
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

        {canManage && (
          <div className="mt-2 space-y-2">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void handleAdd();
              }}
              placeholder="Add a milestone…"
              className="input input-bordered input-sm w-full"
            />
            <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
              <input
                type="date"
                className="input input-bordered input-sm"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                aria-label="Milestone due date"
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
          ) : milestones.length === 0 ? (
            <p className="text-sm text-base-content/50">No milestones yet.</p>
          ) : (
            milestones.map((milestone) => (
              <div
                key={milestone.id}
                className="flex items-center gap-3 rounded-box border border-base-300 bg-base-200/40 px-3 py-2"
              >
                <input
                  type="checkbox"
                  className="checkbox checkbox-sm"
                  checked={milestone.completed}
                  disabled={!canManage}
                  onChange={() => void handleToggle(milestone)}
                />
                <div className="min-w-0 flex-1">
                  <div
                    className={
                      "text-sm " +
                      (milestone.completed
                        ? "text-base-content/40 line-through"
                        : "")
                    }
                  >
                    {milestone.title}
                  </div>
                  <div
                    className={
                      "text-[11px] " +
                      (isOverdue(milestone)
                        ? "text-error"
                        : "text-base-content/40")
                    }
                  >
                    Due {milestone.dueDate || "—"}
                    {isOverdue(milestone) ? " · overdue" : ""}
                    {milestone.completed && milestone.completedAt
                      ? ` · done ${milestone.completedAt.toLocaleDateString()}`
                      : ""}
                  </div>
                </div>
                {canManage && (
                  <button
                    className="btn btn-ghost btn-xs text-base-content/50"
                    onClick={() => void handleDelete(milestone.id)}
                    title="Delete milestone"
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
