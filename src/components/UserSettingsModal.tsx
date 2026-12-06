import { useState } from "react";
import { createPortal } from "react-dom";
import { isValidUsername, updateUsername, USERNAME_RULES } from "../lib/auth";
import { useAuthValue } from "../lib/authContext";

type Props = {
  open: boolean;
  onClose: () => void;
};

export default function UserSettingsModal({ open, onClose }: Props) {
  const { status, refreshProfile } = useAuthValue();
  const profile = status.state === "authorized" ? status.profile : null;

  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);

  // Seed the field when the modal opens / profile is ready.
  const [seededFor, setSeededFor] = useState<string | null>(null);
  if (open && profile && seededFor !== profile.username) {
    setValue(profile.username);
    setSeededFor(profile.username);
    setTouched(false);
    setError(null);
  }

  if (!open || !profile) return null;

  const valid = isValidUsername(value);
  const canSave = value !== profile.username && valid && !saving;

  async function handleSave() {
    if (!profile || !valid || saving) return;
    setSaving(true);
    setError(null);
    try {
      await updateUsername(profile.docId, value);
      await refreshProfile();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  }

  return createPortal(
    <div data-theme="meganinho" className="modal modal-open">
      <div className="modal-box text-base-content">
        <h3 className="font-bold text-lg">Settings</h3>

        <div className="space-y-4 py-4">
          <div>
            <label className="label text-sm pb-1">Username</label>
            <input
              type="text"
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                setTouched(true);
                setError(null);
              }}
              placeholder="e.g. BrunoFernandes"
              className="input input-bordered input-sm w-full font-mono"
              autoFocus
            />
            <p className="mt-1 text-xs text-base-content/40">
              {USERNAME_RULES}
            </p>
            {touched && value !== "" && !valid && (
              <p className="mt-1 text-xs text-error">
                Invalid — no spaces, and each word must start with a capital
                letter.
              </p>
            )}
          </div>

          <div className="flex items-center justify-between rounded-box bg-base-200/50 px-3 py-2 text-xs">
            <span className="text-base-content/60">Email</span>
            <span className="font-medium">{profile.email}</span>
          </div>
          <div className="flex items-center justify-between rounded-box bg-base-200/50 px-3 py-2 text-xs">
            <span className="text-base-content/60">Department</span>
            <span className="font-medium">{profile.department}</span>
          </div>

          {error && (
            <div className="alert alert-error py-2 text-sm">
              <span>Save failed: {error}</span>
            </div>
          )}
        </div>

        <div className="modal-action">
          <button className="btn btn-ghost" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button
            className="btn btn-primary"
            onClick={handleSave}
            disabled={!canSave}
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
