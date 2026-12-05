import { useState } from "react";
import { createPortal } from "react-dom";
import {
  createSystem,
  updateSystem,
  type SystemDefinition,
} from "../lib/systems";

type Props = {
  /** Page key the list belongs to, e.g. "deps-dynamics". */
  department: string;
  /** The system being edited, or null to create a new one. */
  system: SystemDefinition | null;
  /** Display order for a newly created system (max + 1). */
  nextOrder: number;
  onClose: () => void;
  onSaved: () => void;
};

type FormState = {
  label: string;
  startDate: string;
  endDate: string;
};

export default function SystemFormModal({
  department,
  system,
  nextOrder,
  onClose,
  onSaved,
}: Props) {
  const [form, setForm] = useState<FormState>(
    system
      ? {
          label: system.label,
          startDate: system.startDate,
          endDate: system.endDate,
        }
      : { label: "", startDate: "", endDate: "" },
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  const datesInvalid =
    form.startDate !== "" &&
    form.endDate !== "" &&
    form.endDate < form.startDate;
  const canSave = form.label.trim() !== "" && !datesInvalid && !saving;

  async function save() {
    if (!canSave) return;
    setSaving(true);
    setError(null);
    try {
      if (system) {
        await updateSystem({
          code: system.code,
          label: form.label,
          startDate: form.startDate,
          endDate: form.endDate,
        });
      } else {
        await createSystem({
          department,
          label: form.label,
          startDate: form.startDate,
          endDate: form.endDate,
          order: nextOrder,
        });
      }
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
          {system ? `Edit system — ${system.label}` : "New system"}
        </h3>
        <div className="space-y-4 py-4">
          <div>
            <label className="label pb-1 text-sm">Label *</label>
            <input
              className="input input-bordered input-sm w-full"
              value={form.label}
              onChange={(e) => set("label", e.target.value)}
              placeholder="Rear wing aero package"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label pb-1 text-sm">Planned start</label>
              <input
                type="date"
                className="input input-bordered input-sm w-full"
                value={form.startDate}
                onChange={(e) => set("startDate", e.target.value)}
              />
            </div>
            <div>
              <label className="label pb-1 text-sm">Planned end</label>
              <input
                type="date"
                className={`input input-bordered input-sm w-full${datesInvalid ? " input-error" : ""}`}
                value={form.endDate}
                onChange={(e) => set("endDate", e.target.value)}
              />
            </div>
          </div>
          {datesInvalid ? (
            <p className="text-xs text-error">
              Planned end must be on or after planned start.
            </p>
          ) : (
            form.startDate === "" &&
            form.endDate === "" && (
              <p className="text-xs text-base-content/60">
                Without dates, this system won&apos;t appear on the Timeline
                until it is reported.
              </p>
            )
          )}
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
            {saving ? "Saving…" : system ? "Save changes" : "Add system"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
