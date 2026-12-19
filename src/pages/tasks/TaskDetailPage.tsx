import { useEffect, useState } from "react";
import { getMembers, type Member } from "../../lib/members";
import { canManageTasksOnPage } from "../../lib/auth";
import {
  getTask,
  deleteTask,
  setTaskCompleted,
  type DepartmentTask,
} from "../../lib/tasks";
import { useAuth } from "../../lib/authContext";
import { DEPARTMENT_LABELS } from "../../lib/departments";
import { safePhotoUrl } from "../../lib/accessRequests";
import TaskFormModal from "../../components/TaskFormModal";

type Props = {
  taskId: string;
  onNavigate: (page: string) => void;
};

export default function TaskDetailPage({ taskId, onNavigate }: Props) {
  const auth = useAuth();
  const [task, setTask] = useState<DepartmentTask | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);

  const myDepartment =
    auth.state === "authorized" ? auth.profile.department : null;
  const username = auth.state === "authorized" ? auth.profile.username : "";

  function reload() {
    return getTask(taskId)
      .then((loaded) => {
        setTask(loaded);
        setError(null);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : String(err));
      })
      .finally(() => {
        setLoading(false);
      });
  }

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void reload();
    getMembers()
      .then((all) => {
        if (!cancelled) setMembers(all);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taskId]);

  async function handleToggle() {
    if (!task || !canManage || busy) return;
    setBusy(true);
    try {
      await setTaskCompleted(task.id, !task.completed);
      await reload();
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!task || !canManage || busy) return;
    if (!window.confirm(`Delete "${task.title}"?`)) return;
    setBusy(true);
    try {
      await deleteTask(task.id);
      onNavigate("todo");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  const canManage =
    task !== null &&
    myDepartment !== null &&
    canManageTasksOnPage(myDepartment, task.department);

  return (
    <div className="max-w-3xl space-y-6">
      {error && (
        <div className="alert alert-error py-2 text-sm">
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body">
            <span className="loading loading-spinner loading-md" />
            <p className="text-sm text-base-content/70">Loading task…</p>
          </div>
        </div>
      ) : !task ? (
        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body items-center text-center">
            <h2 className="card-title text-lg">Task not found or deleted.</h2>
            <button
              className="btn btn-outline btn-sm"
              onClick={() => onNavigate("todo")}
            >
              Back to tasks
            </button>
          </div>
        </div>
      ) : (
        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body space-y-5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <div className="badge badge-outline badge-info">
                {DEPARTMENT_LABELS[task.department] ?? task.department}
              </div>
              {task.completed ? (
                <span className="badge badge-ghost">Done</span>
              ) : (
                <span className="badge badge-success badge-outline">Open</span>
              )}
              {task.feedbackId && (
                <span className="badge badge-ghost badge-sm font-mono">
                  [{task.feedbackId}]
                </span>
              )}
              {canManage && (
                <div className="ml-auto flex items-center gap-2">
                  <button
                    className="btn btn-outline btn-sm"
                    disabled={busy}
                    onClick={() => void handleToggle()}
                  >
                    {task.completed ? "Reopen" : "Mark done"}
                  </button>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => setEditing(true)}
                  >
                    Edit task
                  </button>
                  <button
                    className="btn btn-ghost btn-sm text-error"
                    disabled={busy}
                    onClick={() => void handleDelete()}
                  >
                    Delete
                  </button>
                </div>
              )}
            </div>

            <div>
              <h1
                className={
                  "text-3xl font-semibold " +
                  (task.completed ? "text-base-content/40 line-through" : "")
                }
              >
                {task.title}
              </h1>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <div className="eyebrow">Window</div>
                <p className="font-mono text-sm">
                  {task.startDate} → {task.endDate}
                </p>
              </div>
              <div>
                <div className="eyebrow">Created by</div>
                <p className="text-sm">
                  {task.createdBy}
                  {task.createdAt.getTime()
                    ? ` · added ${task.createdAt.toLocaleDateString()}`
                    : ""}
                </p>
              </div>
              <div className="sm:col-span-2">
                <div className="eyebrow">
                  Assignees{" "}
                  {task.assignees.length > 0 && `(${task.assignees.length})`}
                </div>
                {task.assignees.length === 0 ? (
                  <p className="text-sm text-base-content/50">Unassigned</p>
                ) : (
                  <div className="mt-1 flex flex-wrap gap-2">
                    {task.assignees.map((name: string) => {
                      const member = members.find((m) => m.username === name);
                      const photo = member
                        ? safePhotoUrl(member.photoURL)
                        : null;
                      return (
                        <div
                          key={name}
                          className="flex items-center gap-1.5 rounded-box border border-base-300 bg-base-200/40 py-1 pl-1 pr-2.5"
                        >
                          {photo ? (
                            <img
                              src={photo}
                              alt=""
                              referrerPolicy="no-referrer"
                              loading="lazy"
                              className="size-6 rounded-full object-cover"
                            />
                          ) : (
                            <div className="grid size-6 place-items-center rounded-full bg-primary/15 text-[10px] font-medium">
                              {name.slice(0, 1).toUpperCase()}
                            </div>
                          )}
                          <span className="text-sm">{name}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {task.completed && task.completedAt && (
              <p className="text-sm text-base-content/50">
                Completed {task.completedAt.toLocaleDateString()}.
              </p>
            )}
          </div>
        </div>
      )}

      {editing && task && (
        <TaskFormModal
          department={task.department}
          username={username}
          task={task}
          members={members}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            void reload();
          }}
        />
      )}
    </div>
  );
}
