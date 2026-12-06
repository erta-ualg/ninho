import { useEffect, useMemo, useState } from "react";
import { getOpenTasks, type DepartmentTask } from "../../lib/tasks";
import { DEPARTMENT_LABELS } from "../../lib/departments";

export default function TodoPage({
  onOpenTask,
}: {
  onOpenTask?: (id: string) => void;
}) {
  const [tasks, setTasks] = useState<DepartmentTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getOpenTasks()
      .then((list) => {
        if (cancelled) return;
        setTasks(list);
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : String(e));
      })
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const groups = useMemo(() => {
    const byDept = new Map<string, DepartmentTask[]>();
    for (const task of tasks) {
      const list = byDept.get(task.department) ?? [];
      list.push(task);
      byDept.set(task.department, list);
    }
    return [...byDept.entries()]
      .map(([department, deptTasks]) => ({
        department,
        label: DEPARTMENT_LABELS[department] ?? department,
        tasks: deptTasks,
      }))
      .sort(
        (a, b) =>
          b.tasks.length - a.tasks.length || a.label.localeCompare(b.label),
      );
  }, [tasks]);

  return (
    <div className="max-w-full space-y-6">
      <div className="flex items-center gap-3">
        <div className="hazard-stripes h-6 w-10 shrink-0" aria-hidden />
        <div>
          <h1 className="text-3xl font-semibold">TODO</h1>
          <p className="text-sm italic text-base-content/50">
            Every department's open tasks in one place.
          </p>
        </div>
      </div>

      {error ? (
        <div className="alert alert-error py-2 text-sm">
          <span>Failed to load tasks: {error}</span>
        </div>
      ) : loading ? (
        <p className="text-sm text-base-content/50">Loading…</p>
      ) : groups.length === 0 ? (
        <p className="text-sm text-base-content/50">No open tasks anywhere.</p>
      ) : (
        groups.map((group) => (
          <div
            key={group.department}
            className="card bg-base-100 border border-base-300 rounded-box"
          >
            <div className="card-body">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <h2 className="card-title text-lg">{group.label}</h2>
                <span className="badge badge-ghost">
                  {group.tasks.length} open
                </span>
              </div>
              <div className="mt-2 space-y-2">
                {group.tasks.map((task) => (
                  <div
                    key={task.id}
                    className={
                      "flex items-center gap-3 rounded-box border border-base-300 bg-base-200/40 px-3 py-2" +
                      (onOpenTask
                        ? " cursor-pointer hover:border-primary/40"
                        : "")
                    }
                    onClick={onOpenTask ? () => onOpenTask(task.id) : undefined}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-sm">{task.title}</div>
                      <div className="text-[11px] text-base-content/40">
                        {task.createdBy} · {task.startDate} → {task.endDate}
                        {task.createdAt.getTime()
                          ? ` · added ${task.createdAt.toLocaleDateString()}`
                          : ""}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
