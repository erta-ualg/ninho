import { useEffect, useState } from "react";
import {
  deleteTask,
  getTasks,
  setTaskCompleted,
  type DepartmentTask,
} from "../lib/tasks";
import { getMembers, type Member } from "../lib/members";
import { DEPARTMENT_TO_PAGE, type Department } from "../lib/auth";
import { safePhotoUrl } from "../lib/accessRequests";
import TaskFormModal from "./TaskFormModal";

type Props = {
  department: string;
  /** Whether the signed-in user may add/complete/delete tasks here. */
  canManage: boolean;
  username: string;
};

/** Avatar + username badge for a task's assignee; degrades to plain text
 *  when the member lookup misses (e.g. username changed mid-flight). */
function AssigneeBadge({
  task,
  members,
}: {
  task: DepartmentTask;
  members: Member[];
}) {
  const primary = task.assignees[0] ?? "";
  const member = members.find((m) => m.username === primary);
  const photo = member ? safePhotoUrl(member.photoURL) : null;
  if (primary === "") return null;
  return (
    <div className="flex shrink-0 items-center gap-1.5" title="Assignee">
      {photo ? (
        <img
          src={photo}
          alt=""
          referrerPolicy="no-referrer"
          loading="lazy"
          className="size-6 rounded-full object-cover"
        />
      ) : member ? (
        <div className="grid size-6 place-items-center rounded-full bg-primary/15 text-[10px] font-medium">
          {member.username.slice(0, 1).toUpperCase()}
        </div>
      ) : null}
      <span className="text-[11px] text-base-content/60">
        {primary}
        {task.assignees.length > 1 ? ` +${task.assignees.length - 1}` : ""}
      </span>
    </div>
  );
}

export default function TasksCard({ department, canManage, username }: Props) {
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

  // The safe roster mirror (team-readable), scoped to the departments that
  // map to this page.
  useEffect(() => {
    let cancelled = false;
    getMembers()
      .then((all) => {
        if (cancelled) return;
        setMembers(
          all.filter(
            (m) =>
              DEPARTMENT_TO_PAGE[m.department as Department] === department,
          ),
        );
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [department]);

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
                className="flex items-center gap-3 rounded-box border border-base-300 bg-base-200/40 px-3 py-2"
              >
                <label className="flex items-center gap-2 cursor-pointer">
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
                {task.assignees.length > 0 && (
                  <AssigneeBadge task={task} members={members} />
                )}
                {canManage && (
                  <>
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
                  </>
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
