import { useState } from "react";
import { createPortal } from "react-dom";
import {
  addRepo,
  REPO_STATUSES,
  updateRepo,
  type Repo,
  type RepoInput,
  type RepoStatus,
} from "../lib/repos";

type Props = {
  repo: Repo | null;
  onClose: () => void;
  onSaved: () => void;
};

const empty: RepoInput = {
  name: "",
  url: "",
  description: "",
  status: "active",
};

export default function RepoFormModal({ repo, onClose, onSaved }: Props) {
  const [form, setForm] = useState<RepoInput>(
    repo
      ? {
          name: repo.name,
          url: repo.url,
          description: repo.description,
          status: repo.status,
        }
      : empty,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof RepoInput>(key: K, value: RepoInput[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function save() {
    if (!form.name.trim() || !form.url.trim() || saving) return;
    setSaving(true);
    setError(null);
    try {
      if (repo) await updateRepo(repo.id, form);
      else await addRepo(form);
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
          {repo ? `Edit — ${repo.name}` : "New repository"}
        </h3>
        <div className="space-y-4 py-4">
          <div>
            <label className="label pb-1 text-sm">Name *</label>
            <input
              className="input input-bordered input-sm w-full"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="Telemetry dashboard"
            />
          </div>
          <div>
            <label className="label pb-1 text-sm">URL *</label>
            <input
              type="url"
              className="input input-bordered input-sm w-full"
              value={form.url}
              onChange={(e) => set("url", e.target.value)}
              placeholder="https://github.com/..."
            />
          </div>
          <div>
            <label className="label pb-1 text-sm">Description</label>
            <textarea
              className="textarea textarea-bordered min-h-24 w-full"
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              placeholder="What this repository contains"
            />
          </div>
          <div>
            <label className="label pb-1 text-sm">Status</label>
            <select
              className="select select-bordered select-sm w-full"
              value={form.status}
              onChange={(e) => set("status", e.target.value as RepoStatus)}
            >
              {REPO_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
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
            disabled={!form.name.trim() || !form.url.trim() || saving}
          >
            {saving && <span className="loading loading-spinner loading-xs" />}
            Save
          </button>
        </div>
      </div>
      <div className="modal-backdrop" onClick={onClose} />
    </div>,
    document.body,
  );
}
