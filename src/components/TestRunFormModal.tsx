import { useState } from "react";
import { createPortal } from "react-dom";
import {
  addTestRun,
  deleteTestRun,
  getLatestCommit,
  updateTestRun,
  RUN_STATUSES,
  type TestRun,
  type TestRunInput,
} from "../lib/testRuns";
import { useAuth } from "../lib/authContext";
import { safeHref } from "../lib/url";

type Props = {
  run: TestRun | null;
  onClose: () => void;
  onSaved: () => void;
};

const empty: TestRunInput = {
  date: "",
  time: "",
  track: "",
  driver: "",
  config: "Real",
  status: "Planned",
  notes: "",
  telemetryUrl: "",
  commit: "",
  distance: 0,
  lapTime: "",
};

export default function TestRunFormModal({ run, onClose, onSaved }: Props) {
  const auth = useAuth();
  const username = auth.state === "authorized" ? auth.profile.username : "";

  const [form, setForm] = useState<TestRunInput>(() =>
    run
      ? {
          date: run.date,
          time: run.time,
          track: run.track,
          driver: run.driver,
          config: run.config,
          status: run.status,
          notes: run.notes,
          telemetryUrl: run.telemetryUrl,
          commit: run.commit,
          distance: run.distance,
          lapTime: run.lapTime,
        }
      : { ...empty },
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [latestBusy, setLatestBusy] = useState(false);

  function set<K extends keyof TestRunInput>(key: K, value: TestRunInput[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  // Pull the most recent commit for the selected config into the commit field.
  async function handleUseLatest() {
    if (latestBusy) return;
    setLatestBusy(true);
    setError(null);
    try {
      const commit = await getLatestCommit(form.config);
      if (commit) {
        set("commit", commit);
      } else {
        setError(`No commit recorded yet for ${form.config}.`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLatestBusy(false);
    }
  }

  async function handleSave() {
    if (form.track.trim() === "" || saving) return;
    setSaving(true);
    setError(null);
    try {
      if (run) {
        await updateTestRun(run.id, form);
      } else {
        await addTestRun(form, username);
      }
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!run || saving) return;
    if (!window.confirm(`Delete this test run? This cannot be undone.`)) return;
    setSaving(true);
    setError(null);
    try {
      await deleteTestRun(run.id);
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  }

  const canSave = form.track.trim() !== "" && !saving;

  return createPortal(
    <div data-theme="meganinho" className="modal modal-open">
      <div className="modal-box text-base-content max-h-[90svh] overflow-y-auto">
        <h3 className="font-bold text-lg">
          {run ? "Edit test run" : "New test run"}
        </h3>

        <div className="space-y-4 py-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label text-sm pb-1">Date *</label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => set("date", e.target.value)}
                className="input input-bordered input-sm w-full"
              />
            </div>
            <div>
              <label className="label text-sm pb-1">Time</label>
              <input
                type="time"
                value={form.time}
                onChange={(e) => set("time", e.target.value)}
                className="input input-bordered input-sm w-full"
              />
            </div>
          </div>

          <div>
            <label className="label text-sm pb-1">Track *</label>
            <input
              type="text"
              value={form.track}
              onChange={(e) => set("track", e.target.value)}
              placeholder="Autódromo do Estoril"
              className="input input-bordered input-sm w-full"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label text-sm pb-1">Driver</label>
              <input
                type="text"
                value={form.driver}
                onChange={(e) => set("driver", e.target.value)}
                className="input input-bordered input-sm w-full"
              />
            </div>
            <div>
              <label className="label text-sm pb-1">Config</label>
              <select
                className="select select-bordered select-sm w-full"
                value={form.config}
                onChange={(e) => set("config", e.target.value)}
              >
                <option value="Real">Real</option>
                <option value="Theoretical">Theoretical</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label text-sm pb-1">Status</label>
              <select
                className="select select-bordered select-sm w-full"
                value={form.status}
                onChange={(e) =>
                  set("status", e.target.value as TestRunInput["status"])
                }
              >
                {RUN_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label text-sm pb-1">Commit</label>
              <input
                type="text"
                value={form.commit}
                onChange={(e) => set("commit", e.target.value)}
                placeholder="b465bbd"
                className="input input-bordered input-sm w-full font-mono"
              />
              {form.commit === "" && (
                <button
                  type="button"
                  className="mt-1 text-xs text-info link link-hover"
                  onClick={handleUseLatest}
                  disabled={latestBusy}
                >
                  {latestBusy ? "Loading…" : `Use latest ${form.config} commit`}
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label text-sm pb-1">Distance (km)</label>
              <input
                type="number"
                min={0}
                value={form.distance}
                onChange={(e) => set("distance", Number(e.target.value))}
                className="input input-bordered input-sm w-full font-mono"
              />
            </div>
            <div>
              <label className="label text-sm pb-1">Best lap</label>
              <input
                type="text"
                value={form.lapTime}
                onChange={(e) => set("lapTime", e.target.value)}
                placeholder="1:24.7"
                className="input input-bordered input-sm w-full font-mono"
              />
            </div>
          </div>

          <div>
            <label className="label text-sm pb-1">Telemetry link</label>
            <input
              type="text"
              value={form.telemetryUrl}
              onChange={(e) => set("telemetryUrl", e.target.value)}
              placeholder="https://... or runs/2026/....telemetry"
              className="input input-bordered input-sm w-full font-mono"
            />
            {safeHref(form.telemetryUrl) && (
              <a
                href={safeHref(form.telemetryUrl)}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-block text-xs text-info link link-hover"
              >
                Open link
              </a>
            )}
          </div>

          <div>
            <label className="label text-sm pb-1">Notes</label>
            <textarea
              value={form.notes}
              onChange={(e) => set("notes", e.target.value)}
              rows={3}
              className="textarea textarea-bordered w-full resize-y text-sm"
              placeholder="What happened, conditions, findings..."
            />
          </div>

          {error && (
            <div className="alert alert-error py-2 text-sm">
              <span>{error}</span>
            </div>
          )}
        </div>

        <div className="modal-action">
          {run && (
            <button
              className="btn btn-ghost btn-error mr-auto"
              onClick={handleDelete}
              disabled={saving}
            >
              Delete
            </button>
          )}
          <button className="btn btn-ghost" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button
            className="btn btn-primary"
            onClick={handleSave}
            disabled={!canSave}
          >
            {saving && <span className="loading loading-spinner loading-xs" />}
            {run ? "Save changes" : "Add run"}
          </button>
        </div>
      </div>
      <div className="modal-backdrop" onClick={onClose} />
    </div>,
    document.body,
  );
}
