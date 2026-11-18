import { useEffect, useState } from "react";
import {
  addTask,
  deleteTask,
  getTasks,
  setTaskCompleted,
  updateTask,
  type DepartmentTask,
} from "../lib/tasks";

type Props = {
  department: string;
  /** Whether the signed-in user may add/complete/delete tasks here. */
  canManage: boolean;
  username: string;
};

export default function TasksCard({ department, canManage, username }: Props) {
  const [tasks, setTasks] = useState<DepartmentTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState("");
  const [startDate, setStartDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [endDate, setEndDate] = useState(() =>
    new Date(Date.now() + 86_400_000).toISOString().slice(0, 10),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState({
    title: "",
    startDate: "",
    endDate: "",
  });

  async function reload() {
    setTasks(await getTasks(department));
    setLoading(false);
  }

  function startEdit(task: DepartmentTask) {
    if (!canManage || busy) return;
    setError(null);
    setEditingId(task.id);
    setEditDraft({
      title: task.title,
      startDate: task.startDate,
      endDate: task.endDate,
    });
  }

  function cancelEdit() {
    setError(null);
    setEditingId(null);
  }

  const editInvalid =
    editDraft.title.trim() === "" ||
    !editDraft.startDate ||
    !editDraft.endDate ||
    editDraft.endDate < editDraft.startDate;

  /** Firestore's terse codes read badly for non-technical managers; map the
   *  common not-found race (someone deleted the task mid-edit) to a sentence. */
  function friendlyEditError(err: unknown): string {
    const message = err instanceof Error ? err.message : String(err);
    if (/No document to update|not-found/i.test(message)) {
      return "This task was deleted by someone else.";
    }
    return `Edit failed: ${message}`;
  }

  async function handleEditSave() {
    if (editingId === null || editInvalid || busy) return;
    setBusy(true);
    setError(null);
    try {
      await updateTask(
        editingId,
        editDraft.title,
        editDraft.startDate,
        editDraft.endDate,
      );
    } catch (err) {
      setError(friendlyEditError(err));
      return;
    } finally {
      setBusy(false);
    }
    // The edit is saved; clear edit mode before refetching so a failed or
    // slow reload can't read as a failed save.
    setEditingId(null);
    await reload();
  }

  useEffect(() => {
    let cancelled = false;
    getTasks(department).then((list) => {
      if (cancelled) return;
      setTasks(list);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [department]);

  const open = tasks.filter((t) => !t.completed).length;

  async function handleAdd() {
    if (!canManage || draft.trim() === "" || busy) return;
    setBusy(true);
    setError(null);
    try {
      await addTask(department, draft.trim(), username, startDate, endDate);
      setDraft("");
      await reload();
    } finally {
      setBusy(false);
    }
  }

  async function handleToggle(task: DepartmentTask) {
    if (!canManage || busy) return;
    setBusy(true);
    setError(null);
    try {
      await setTaskCompleted(task.id, !task.completed);
      await reload();
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: string) {
    if (!canManage || busy) return;
    setBusy(true);
    setError(null);
    try {
      await deleteTask(id);
      await reload();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card bg-base-100 border border-base-300 rounded-box">
      <div className="card-body">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h2 className="card-title text-lg">Tasks</h2>
          <span className="badge badge-ghost">
            {loading ? "—" : `${open} open`}
          </span>
        </div>

        {canManage && (
          <div className="mt-2 space-y-2">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleAdd();
              }}
              placeholder="Add a task…"
              className="input input-bordered input-sm w-full"
            />
            <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
              <input
                type="date"
                className="input input-bordered input-sm"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                aria-label="Task start date"
              />
              <input
                type="date"
                className="input input-bordered input-sm"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                aria-label="Task end date"
              />
              <button
                className="btn btn-primary btn-sm"
                onClick={handleAdd}
                disabled={
                  draft.trim() === "" ||
                  !startDate ||
                  !endDate ||
                  endDate < startDate ||
                  busy
                }
              >
                Add
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="alert alert-error py-2 text-sm">
            <span>{error}</span>
          </div>
        )}

        <div className="mt-2 space-y-2">
          {loading ? (
            <p className="text-sm text-base-content/50">Loading…</p>
          ) : tasks.length === 0 ? (
            <p className="text-sm text-base-content/50">No tasks yet.</p>
          ) : (
            tasks.map((task) =>
              task.id === editingId && canManage ? (
                <div
                  key={task.id}
                  className="rounded-box border border-base-300 bg-base-200/40 px-3 py-2"
                >
                  <div className="flex items-center gap-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        className="checkbox checkbox-sm"
                        checked={task.completed}
                        disabled={busy}
                        onChange={() => handleToggle(task)}
                      />
                    </label>
                    <input
                      type="text"
                      value={editDraft.title}
                      onChange={(e) =>
                        setEditDraft((prev) => ({
                          ...prev,
                          title: e.target.value,
                        }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleEditSave();
                      }}
                      className="input input-bordered input-sm min-w-0 flex-1"
                      aria-label="Task title"
                    />
                  </div>
                  <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_1fr_auto_auto]">
                    <input
                      type="date"
                      className="input input-bordered input-sm"
                      value={editDraft.startDate}
                      onChange={(e) =>
                        setEditDraft((prev) => ({
                          ...prev,
                          startDate: e.target.value,
                        }))
                      }
                      aria-label="Edit start date"
                    />
                    <input
                      type="date"
                      className="input input-bordered input-sm"
                      value={editDraft.endDate}
                      onChange={(e) =>
                        setEditDraft((prev) => ({
                          ...prev,
                          endDate: e.target.value,
                        }))
                      }
                      aria-label="Edit end date"
                    />
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={handleEditSave}
                      disabled={editInvalid || busy}
                    >
                      Save
                    </button>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={cancelEdit}
                      disabled={busy}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  key={task.id}
                  className="flex items-center gap-3 rounded-box border border-base-300 bg-base-200/40 px-3 py-2"
                >
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      className="checkbox checkbox-sm"
                      checked={task.completed}
                      disabled={!canManage}
                      onChange={() => handleToggle(task)}
                    />
                  </label>
                  <div className="min-w-0 flex-1">
                    <div
                      className={
                        "text-sm " +
                        (task.completed
                          ? "text-base-content/40 line-through"
                          : "")
                      }
                    >
                      {task.title}
                    </div>
                    <div className="text-[11px] text-base-content/40">
                      {task.createdBy} · {task.startDate} → {task.endDate}
                      {task.createdAt.getTime()
                        ? ` · added ${task.createdAt.toLocaleDateString()}`
                        : ""}
                      {task.completed && task.completedAt
                        ? ` · done ${task.completedAt.toLocaleDateString()}`
                        : ""}
                    </div>
                  </div>
                  {canManage && (
                    <>
                      <button
                        className="btn btn-ghost btn-xs text-base-content/50"
                        onClick={() => startEdit(task)}
                        title="Edit task"
                        disabled={busy}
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
                          <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                        </svg>
                      </button>
                      <button
                        className="btn btn-ghost btn-xs text-base-content/50"
                        onClick={() => handleDelete(task.id)}
                        title="Delete task"
                        disabled={busy}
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
                    </>
                  )}
                </div>
              ),
            )
          )}
        </div>
      </div>
    </div>
  );
}
