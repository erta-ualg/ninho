import { useState } from "react";
import { createPortal } from "react-dom";
import {
  addSponsor,
  addSponsorNote,
  deleteSponsorNote,
  updateSponsor,
  SPONSOR_TIERS,
  SPONSOR_STATUSES,
  type Sponsor,
  type SponsorInput,
} from "../lib/sponsors";
import { useAuth } from "../lib/authContext";

type Props = {
  sponsor: Sponsor | null;
  onClose: () => void;
  onSaved: () => void;
};

const empty: SponsorInput = {
  name: "",
  tier: "lead",
  status: "lead",
  industry: "",
  contactName: "",
  contactEmail: "",
  contactPhone: "",
  committed: 0,
  contribution: "",
  partnershipStart: "",
  partnershipEnd: "",
  responsible: "",
  lastInstagramPost: "",
  lastLinkedinPost: "",
};

export default function SponsorFormModal({ sponsor, onClose, onSaved }: Props) {
  const auth = useAuth();
  const username = auth.state === "authorized" ? auth.profile.username : "";

  const [form, setForm] = useState<SponsorInput>(() =>
    sponsor
      ? {
          name: sponsor.name,
          tier: sponsor.tier,
          status: sponsor.status,
          industry: sponsor.industry,
          contactName: sponsor.contactName,
          contactEmail: sponsor.contactEmail,
          contactPhone: sponsor.contactPhone,
          committed: sponsor.committed,
          contribution: sponsor.contribution,
          partnershipStart: sponsor.partnershipStart,
          partnershipEnd: sponsor.partnershipEnd,
          responsible: sponsor.responsible,
          lastInstagramPost: sponsor.lastInstagramPost,
          lastLinkedinPost: sponsor.lastLinkedinPost,
        }
      : { ...empty },
  );
  const [noteText, setNoteText] = useState("");
  const [pendingNotes, setPendingNotes] = useState<
    { text: string; by: string }[]
  >([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof SponsorInput>(key: K, value: SponsorInput[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSave() {
    if (form.name.trim() === "" || saving) return;
    setSaving(true);
    setError(null);
    try {
      if (sponsor) {
        await updateSponsor(sponsor.id, form);
      } else {
        await addSponsor(form, pendingNotes);
      }
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  }

  async function handleAddNote() {
    if (noteText.trim() === "" || saving) return;
    const text = noteText.trim();
    if (sponsor) {
      setSaving(true);
      setError(null);
      try {
        await addSponsorNote(sponsor.id, text, username);
        setNoteText("");
        onSaved();
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      } finally {
        setSaving(false);
      }
    } else {
      setPendingNotes((prev) => [...prev, { text, by: username }]);
      setNoteText("");
    }
  }

  async function handleDeleteNote(note: Sponsor["notes"][number]) {
    if (!sponsor || saving) return;
    setSaving(true);
    setError(null);
    try {
      await deleteSponsorNote(sponsor.id, note);
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  }

  const canSave = form.name.trim() !== "" && !saving;

  return createPortal(
    <div data-theme="meganinho" className="modal modal-open">
      <div className="modal-box text-base-content max-h-[90svh] overflow-y-auto">
        <h3 className="font-bold text-lg">
          {sponsor ? `Edit — ${sponsor.name}` : "New sponsor"}
        </h3>

        <div className="space-y-4 py-4">
          <div>
            <label className="label text-sm pb-1">Name *</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="e.g. Bosch"
              className="input input-bordered input-sm w-full"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label text-sm pb-1">Tier</label>
              <select
                className="select select-bordered select-sm w-full"
                value={form.tier}
                onChange={(e) =>
                  set("tier", e.target.value as SponsorInput["tier"])
                }
              >
                {SPONSOR_TIERS.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label text-sm pb-1">Status</label>
              <select
                className="select select-bordered select-sm w-full"
                value={form.status}
                onChange={(e) =>
                  set("status", e.target.value as SponsorInput["status"])
                }
              >
                {SPONSOR_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="label text-sm pb-1">What they gave us</label>
            <textarea
              value={form.contribution}
              onChange={(e) => set("contribution", e.target.value)}
              placeholder="e.g. Carbon fiber sheets, machining support, or €5,000"
              className="textarea textarea-bordered min-h-24 w-full"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label text-sm pb-1">Starts</label>
              <input
                type="date"
                value={form.partnershipStart}
                onChange={(e) => set("partnershipStart", e.target.value)}
                className="input input-bordered input-sm w-full"
              />
            </div>
            <div>
              <label className="label text-sm pb-1">
                Ends (optional)
              </label>
              <input
                type="date"
                value={form.partnershipEnd}
                onChange={(e) => set("partnershipEnd", e.target.value)}
                className="input input-bordered input-sm w-full"
              />
            </div>
          </div>

          <div>
            <label className="label text-sm pb-1">Industry</label>
            <input
              type="text"
              value={form.industry}
              onChange={(e) => set("industry", e.target.value)}
              placeholder="e.g. Automotive"
              className="input input-bordered input-sm w-full"
            />
          </div>

          <div className="rounded-box bg-base-200/50 p-3">
            <div className="eyebrow mb-2">Contact</div>
            <div className="space-y-3">
              <input
                type="text"
                value={form.contactName}
                onChange={(e) => set("contactName", e.target.value)}
                placeholder="Contact name"
                className="input input-bordered input-sm w-full"
              />
              <input
                type="text"
                value={form.contactEmail}
                onChange={(e) => set("contactEmail", e.target.value)}
                placeholder="Email"
                className="input input-bordered input-sm w-full"
              />
              <input
                type="text"
                value={form.contactPhone}
                onChange={(e) => set("contactPhone", e.target.value)}
                placeholder="Phone"
                className="input input-bordered input-sm w-full"
              />
            </div>
          </div>

          <div>
            <label className="label text-sm pb-1">Budget (€)</label>
            <input
              type="number"
              min={0}
              value={form.committed}
              onChange={(e) => set("committed", Number(e.target.value))}
              className="input input-bordered input-sm w-full font-mono"
            />
          </div>

          <div>
            <label className="label text-sm pb-1">Responsible</label>
            <input
              type="text"
              value={form.responsible}
              onChange={(e) => set("responsible", e.target.value)}
              placeholder="e.g. BrunoFernandes"
              className="input input-bordered input-sm w-full"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label text-sm pb-1">Last Instagram post</label>
              <input
                type="date"
                value={form.lastInstagramPost}
                onChange={(e) => set("lastInstagramPost", e.target.value)}
                className="input input-bordered input-sm w-full"
              />
            </div>
            <div>
              <label className="label text-sm pb-1">Last LinkedIn post</label>
              <input
                type="date"
                value={form.lastLinkedinPost}
                onChange={(e) => set("lastLinkedinPost", e.target.value)}
                className="input input-bordered input-sm w-full"
              />
            </div>
          </div>

          <div className="rounded-box border border-base-300 p-3">
            <div className="eyebrow mb-2">Notes</div>
            <div className="max-h-40 space-y-2 overflow-y-auto pr-1">
              {!sponsor && pendingNotes.length === 0 && (
                <p className="text-xs text-base-content/50">No notes yet.</p>
              )}
              {!sponsor && pendingNotes.length > 0 && (
                <p className="text-xs text-base-content/50">
                  Notes will be added when you save this sponsor.
                </p>
              )}
              {sponsor && sponsor.notes.length === 0 && (
                <p className="text-xs text-base-content/50">No notes yet.</p>
              )}
              {pendingNotes.map((note, i) => (
                <div
                  key={"pending-" + i}
                  className="rounded-box bg-base-200/50 p-2"
                >
                  <div className="text-xs text-base-content/80">
                    {note.text}
                  </div>
                  <button
                    className="btn btn-ghost btn-xs text-error"
                    onClick={() =>
                      setPendingNotes((prev) =>
                        prev.filter((_, index) => index !== i),
                      )
                    }
                  >
                    Delete
                  </button>
                  <div className="mt-0.5 text-[10px] text-base-content/40">
                    {note.by}
                  </div>
                </div>
              ))}
              {sponsor &&
                [...sponsor.notes].reverse().map((note, i) => (
                  <div key={i} className="rounded-box bg-base-200/50 p-2">
                    <div className="text-xs text-base-content/80">
                      {note.text}
                    </div>
                    <button
                      className="btn btn-ghost btn-xs text-error"
                      onClick={() => void handleDeleteNote(note)}
                      disabled={saving}
                    >
                      Delete
                    </button>
                    <div className="mt-0.5 text-[10px] text-base-content/40">
                      {note.by} · {note.at.toLocaleDateString()}
                    </div>
                  </div>
                ))}
            </div>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Add a note…"
                className="input input-bordered input-xs w-full"
              />
              <button
                className="btn btn-ghost btn-xs"
                onClick={handleAddNote}
                disabled={noteText.trim() === "" || saving}
              >
                Add
              </button>
            </div>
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
            onClick={handleSave}
            disabled={!canSave}
          >
            {saving && <span className="loading loading-spinner loading-xs" />}
            {sponsor ? "Save changes" : "Add sponsor"}
          </button>
        </div>
      </div>
      <div className="modal-backdrop" onClick={onClose} />
    </div>,
    document.body,
  );
}
