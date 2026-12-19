import { useEffect, useState } from "react";
import {
  deleteTask,
  getTasks,
  setTaskCompleted,
  type DepartmentTask,
} from "../lib/tasks";
import { getMembers, type Member } from "../lib/members";
import { safePhotoUrl } from "../lib/accessRequests";
import TaskFormModal from "./TaskFormModal";

type Props = {
  department: string;
  /** Whether the signed-in user may add/complete/delete tasks here. */
  canManage: boolean;
  username: string;
  /** Opens a task's detail page; rows become clickable when provided. */
  onOpenTask?: (id: string) => void;
};

/** Avatar stack for a task's assignees (up to 3 circles + overflow count);
 *  degrades to initial circles when lookups miss. */
function AssigneeStack({
  task,
  members,
}: {
  task: DepartmentTask;
  members: Member[];
}) {
  if (task.assignees.length === 0) return null;
  const shown = task.assignees.slice(0, 3);
  const overflow = task.assignees.length - shown.length;
  return (
    <div
      className="flex shrink-0 items-center -space-x-1"
      title={`Assignees: ${task.assignees.join(", ")}`}
    >
      {shown.map((name) => {
        const member = members.find((m) => m.username === name);
        const photo = member ? safePhotoUrl(member.photoURL) : null;
        return photo ? (
          <img
            key={name}
            src={photo}
            alt={name}
            referrerPolicy="no-referrer"
            loading="lazy"
            className="size-6 rounded-full border border-base-100 object-cover"
          />
        ) : (
          <div
            key={name}
            className="grid size-6 place-items-center rounded-full border border-base-100 bg-primary/15 text-[10px] font-medium"
            title={name}
          >
            {name.slice(0, 1).toUpperCase()}
          </div>
        );
      })}
      {overflow > 0 && (
        <span className="badge badge-ghost badge-sm">+{overflow}</span>
      )}
    </div>
  );
}

export default function TasksCard({
  department,
  canManage,
  username,
  onOpenTask,
}: Props) {
  const [tasks, setTasks] = useState<DepartmentTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState(false);
  const [editingTask, setEditingTask] = useState<DepartmentTask | null>(null);
  const [members, setMembers] = useState<Member[]>([]);

  async function reload() {
    setTasks(await getTasks(department));
    setLoading(false);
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

  // The safe roster mirror (team-readable). The FULL team is loaded so the
  // assignee picker can offer everyone; filtering is client-side.
  useEffect(() => {
    let cancelled = false;
    getMembers()
      .then((all) => {
        if (cancelled) return;
        setMembers(all);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const open = tasks.filter((t) => !t.completed).length;

  async function handleToggle(task: DepartmentTask) {
    if (!canManage || busy) return;
    setBusy(true);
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
          <div className="flex items-center gap-2">
            <span className="badge badge-ghost">
              {loading ? "—" : `${open} open`}
            </span>
            {canManage && (
              <button
                className="btn btn-primary btn-sm"
                onClick={() => setAdding(true)}
              >
                Add task
              </button>
            )}
          </div>
        </div>

        <div className="mt-2 space-y-2">
          {loading ? (
            <p className="text-sm text-base-content/50">Loading…</p>
          ) : tasks.length === 0 ? (
            <p className="text-sm text-base-content/50">No tasks yet.</p>
          ) : (
            tasks.map((task) => (
              <div
                key={task.id}
                className={
                  "flex items-center gap-3 rounded-box border border-base-300 bg-base-200/40 px-3 py-2" +
                  (onOpenTask ? " cursor-pointer hover:border-primary/40" : "")
                }
                onClick={onOpenTask ? () => onOpenTask(task.id) : undefined}
              >
                <label
                  className="flex items-center gap-2 cursor-pointer"
                  onClick={(e) => e.stopPropagation()}
                >
                  <input
                    type="checkbox"
                    className="checkbox checkbox-sm"
                    checked={task.completed}
                    disabled={!canManage || busy}
                    onChange={() => handleToggle(task)}
                  />
                </label>
                <div className="min-w-0 flex-1">
                  <div
                    className={
                      "text-sm " +
                      (task.completed
                        ? "text-base-content/40 line-through"
                        : "") +
                      (onOpenTask ? " group-hover:underline" : "")
                    }
                  >
                    {task.title}
                    {task.feedbackId && (
                      <span className="ml-1.5 font-mono text-[11px] text-base-content/50">
                        [{task.feedbackId}]
                      </span>
                    )}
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
                <AssigneeStack task={task} members={members} />
                {canManage && (
                  <div
                    className="flex items-center gap-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      className="btn btn-ghost btn-xs text-base-content/50"
                      onClick={() => setEditingTask(task)}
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
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
      {(adding || editingTask) && (
        <TaskFormModal
          department={department}
          username={username}
          task={editingTask}
          members={members}
          onClose={() => {
            setAdding(false);
            setEditingTask(null);
          }}
          onSaved={() => {
            setAdding(false);
            setEditingTask(null);
            void reload();
          }}
        />
      )}
    </div>
  );
}
