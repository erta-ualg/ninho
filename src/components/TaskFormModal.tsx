import { useState } from "react";
import { createPortal } from "react-dom";
import { addTask, updateTask, type DepartmentTask } from "../lib/tasks";
import type { Member } from "../lib/members";

type Props = {
  /** Page key the task list belongs to, e.g. "deps-dynamics". */
  department: string;
  /** Signed-in user; becomes createdBy when creating. */
  username: string;
  /** The task being edited, or null to create a new one. */
  task: DepartmentTask | null;
  /** Safe roster mirror to pick an assignee from. */
  members: Member[];
  onClose: () => void;
  onSaved: () => void;
};

type FormState = {
  title: string;
  startDate: string;
  endDate: string;
};

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function tomorrowKey(): string {
  return new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
}

/** Firestore's terse codes read badly for non-technical managers; map the
 *  common not-found race (someone deleted the task mid-edit) to a sentence. */
function friendlySaveError(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err);
  if (/No document to update|not-found/i.test(message)) {
    return "This task was deleted by someone else.";
  }
  return `Save failed: ${message}`;
}

export default function TaskFormModal({
  department,
  username,
  task,
  members,
  onClose,
  onSaved,
}: Props) {
  const [form, setForm] = useState<FormState & { assignees: string[] }>(
    task
      ? {
          title: task.title,
          startDate: task.startDate,
          endDate: task.endDate,
          assignees: task.assignees,
        }
      : {
          title: "",
          startDate: todayKey(),
          endDate: tomorrowKey(),
          assignees: [],
        },
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof (FormState & { assignees: string[] })>(
    key: K,
    value: (FormState & { assignees: string[] })[K],
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  const invalid =
    form.title.trim() === "" ||
    !form.startDate ||
    !form.endDate ||
    form.endDate < form.startDate;
  const canSave = !invalid && !saving;

  async function save() {
    if (!canSave) return;
    setSaving(true);
    setError(null);
    try {
      if (task) {
        await updateTask(
          task.id,
          form.title,
          form.startDate,
          form.endDate,
          form.assignees,
        );
      } else {
        await addTask(
          department,
          form.title.trim(),
          username,
          form.startDate,
          form.endDate,
          form.assignees,
        );
      }
      onSaved();
    } catch (e) {
      setError(friendlySaveError(e));
    } finally {
      setSaving(false);
    }
  }

  return createPortal(
    <div className="modal modal-open" data-theme="meganinho">
      <div className="modal-box text-base-content">
        <h3 className="text-lg font-bold">
          {task ? `Edit task — ${task.title}` : "New task"}
        </h3>
        <div className="space-y-4 py-4">
          <div>
            <label className="label pb-1 text-sm">Title *</label>
            <input
              type="text"
              className="input input-bordered input-sm w-full"
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") save();
              }}
              placeholder="Bleed the brakes before test day"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label pb-1 text-sm">Start date</label>
              <input
                type="date"
                className="input input-bordered input-sm w-full"
                value={form.startDate}
                onChange={(e) => set("startDate", e.target.value)}
              />
            </div>
            <div>
              <label className="label pb-1 text-sm">End date</label>
              <input
                type="date"
                className={`input input-bordered input-sm w-full${
                  form.startDate !== "" &&
                  form.endDate !== "" &&
                  form.endDate < form.startDate
                    ? " input-error"
                    : ""
                }`}
                value={form.endDate}
                onChange={(e) => set("endDate", e.target.value)}
              />
            </div>
          </div>
          {form.startDate !== "" &&
            form.endDate !== "" &&
            form.endDate < form.startDate && (
              <p className="text-xs text-error">
                End date must be on or after the start date.
              </p>
            )}
          <div>
            <label className="label pb-1 text-sm">Assignees</label>
            <select
              className="select select-bordered select-sm w-full"
              value={form.assignees[0] ?? ""}
              onChange={(e) => set("assignees", e.target.value === "" ? [] : [e.target.value])}
            >
              <option value="">Unassigned</option>
              {members.map((member) => (
                <option key={member.username} value={member.username}>
                  {member.username}
                </option>
              ))}
              {/* Keep a task's current assignees selectable even when their
                  membership no longer maps to this page. */}
              {task &&
                task.assignees
                  .filter((name) => !members.some((m) => m.username === name))
                  .map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
            </select>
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
            disabled={!canSave}
          >
            {saving ? "Saving…" : task ? "Save changes" : "Add task"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
