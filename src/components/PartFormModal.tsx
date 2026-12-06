import { useState } from "react";
import { createPortal } from "react-dom";
import {
  addPart,
  deletePart,
  nextPartId,
  updatePart,
  type Part,
  type PartInput,
} from "../lib/parts";

type Props = {
  part: Part | null;
  /** All existing part ids (used to suggest the next id for a new part). */
  existingIds: string[];
  onClose: () => void;
  onSaved: () => void;
};

const empty: PartInput = {
  displayName: "",
  system: "",
  system_code: "",
  supplier: "",
  material: "",
  cost_eur: 0,
  weight_g: 0,
  status: "Active",
  qty_per_car: 1,
  qty_spares: 0,
  assembly: "",
  sub_assembly: "",
  comments: "",
  fsg_part_no: "",
  serial_number: "",
  rationale: "",
  cad_url: "",
  datasheet_url: "",
  makebuy: "b",
  processes: [],
  fasteners: [],
  certifications: [],
};

export default function PartFormModal({
  part,
  existingIds,
  onClose,
  onSaved,
}: Props) {
  const [form, setForm] = useState<PartInput>(() =>
    part
      ? {
          displayName: part.displayName,
          system: part.system,
          system_code: part.system_code,
          supplier: part.supplier,
          material: part.material,
          cost_eur: part.cost_eur,
          weight_g: part.weight_g,
          status: part.status,
          qty_per_car: part.qty_per_car,
          qty_spares: part.qty_spares,
          assembly: part.assembly,
          sub_assembly: part.sub_assembly,
          comments: part.comments,
          fsg_part_no: part.fsg_part_no,
          serial_number: part.serial_number,
          rationale: part.rationale,
          cad_url: part.cad_url,
          datasheet_url: part.datasheet_url,
          makebuy: part.makebuy,
          processes: part.processes ?? [],
          fasteners: part.fasteners ?? [],
          certifications: part.certifications ?? [],
        }
      : { ...empty },
  );
  const [newId, setNewId] = useState("");
  // Comma-separated fields keep their raw text: deriving the input value from the
  // parsed array would strip the separator the moment it is typed.
  const [listText, setListText] = useState(() => ({
    processes: form.processes.join(", "),
    fasteners: form.fasteners.join(", "),
    certifications: form.certifications.join(", "),
  }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof PartInput>(key: K, value: PartInput[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function parseList(raw: string): string[] {
    return raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }

  function savedForm(): PartInput {
    return {
      ...form,
      processes: parseList(listText.processes),
      fasteners: parseList(listText.fasteners),
      certifications: parseList(listText.certifications),
    };
  }

  async function handleSave() {
    if (form.displayName.trim() === "" || saving) return;
    setSaving(true);
    setError(null);
    try {
      const payload = savedForm();
      if (part) {
        await updatePart(part.id, payload);
      } else {
        const id = newId.trim() || nextPartId(form.system_code, existingIds);
        await addPart(id, payload);
      }
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!part || saving) return;
    if (!window.confirm(`Delete part ${part.id}? This cannot be undone.`))
      return;
    setSaving(true);
    setError(null);
    try {
      await deletePart(part.id);
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  }

  const canSave = form.displayName.trim() !== "" && !saving;
  const total = form.qty_per_car * form.cost_eur;

  return createPortal(
    <div data-theme="meganinho" className="modal modal-open">
      <div className="modal-box text-base-content max-h-[90svh] overflow-y-auto">
        <h3 className="font-bold text-lg">
          {part ? `Edit — ${part.id}` : "New part"}
        </h3>

        <div className="space-y-4 py-4">
          {!part && (
            <div>
              <label className="label text-sm pb-1">
                Part ID{" "}
                <span className="text-base-content/40">(blank = auto)</span>
              </label>
              <input
                type="text"
                value={newId}
                onChange={(e) => setNewId(e.target.value)}
                placeholder={nextPartId(form.system_code, existingIds)}
                className="input input-bordered input-sm w-full font-mono"
              />
            </div>
          )}

          <div>
            <label className="label text-sm pb-1">Name *</label>
            <input
              type="text"
              value={form.displayName}
              onChange={(e) => set("displayName", e.target.value)}
              className="input input-bordered input-sm w-full"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label text-sm pb-1">System name</label>
              <input
                type="text"
                value={form.system}
                onChange={(e) => set("system", e.target.value)}
                placeholder="Suspension"
                className="input input-bordered input-sm w-full"
              />
            </div>
            <div>
              <label className="label text-sm pb-1">System code</label>
              <input
                type="text"
                value={form.system_code}
                onChange={(e) => set("system_code", e.target.value)}
                placeholder="SU"
                className="input input-bordered input-sm w-full font-mono uppercase"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label text-sm pb-1">Make / Buy</label>
              <select
                className="select select-bordered select-sm w-full"
                value={form.makebuy}
                onChange={(e) =>
                  set("makebuy", e.target.value as PartInput["makebuy"])
                }
              >
                <option value="b">Buy</option>
                <option value="m">Make</option>
              </select>
            </div>
            <div>
              <label className="label text-sm pb-1">Status</label>
              <select
                className="select select-bordered select-sm w-full"
                value={form.status}
                onChange={(e) => set("status", e.target.value)}
              >
                <option value="Active">Active</option>
                <option value="Stored">Stored</option>
                <option value="Decommissioned">Decommissioned</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label text-sm pb-1">Unit cost (€)</label>
              <input
                type="number"
                min={0}
                value={form.cost_eur}
                onChange={(e) => set("cost_eur", Number(e.target.value))}
                className="input input-bordered input-sm w-full font-mono"
              />
            </div>
            <div>
              <label className="label text-sm pb-1">Qty / car</label>
              <input
                type="number"
                min={0}
                value={form.qty_per_car}
                onChange={(e) => set("qty_per_car", Number(e.target.value))}
                className="input input-bordered input-sm w-full font-mono"
              />
            </div>
            <div>
              <label className="label text-sm pb-1">Qty spares</label>
              <input
                type="number"
                min={0}
                value={form.qty_spares}
                onChange={(e) => set("qty_spares", Number(e.target.value))}
                className="input input-bordered input-sm w-full font-mono"
              />
            </div>
            <div>
              <label className="label text-sm pb-1">Weight (g)</label>
              <input
                type="number"
                min={0}
                value={form.weight_g}
                onChange={(e) => set("weight_g", Number(e.target.value))}
                className="input input-bordered input-sm w-full font-mono"
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-box bg-base-200/50 px-3 py-2 text-xs">
            <span className="text-base-content/60">Line total</span>
            <span className="font-mono font-medium">€{total.toFixed(2)}</span>
          </div>

          <div>
            <label className="label text-sm pb-1">Assembly</label>
            <input
              type="text"
              value={form.assembly}
              onChange={(e) => set("assembly", e.target.value)}
              className="input input-bordered input-sm w-full"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label text-sm pb-1">Supplier</label>
              <input
                type="text"
                value={form.supplier}
                onChange={(e) => set("supplier", e.target.value)}
                className="input input-bordered input-sm w-full"
              />
            </div>
            <div>
              <label className="label text-sm pb-1">Material</label>
              <input
                type="text"
                value={form.material}
                onChange={(e) => set("material", e.target.value)}
                className="input input-bordered input-sm w-full"
              />
            </div>
          </div>

          <div>
            <label className="label text-sm pb-1">Comments</label>
            <input
              type="text"
              value={form.comments}
              onChange={(e) => set("comments", e.target.value)}
              className="input input-bordered input-sm w-full"
            />
          </div>

          <div>
            <label className="label text-sm pb-1">Serial number</label>
            <input
              type="text"
              value={form.serial_number}
              onChange={(e) => set("serial_number", e.target.value)}
              className="input input-bordered input-sm w-full font-mono"
            />
          </div>

          <div>
            <label className="label text-sm pb-1">Why</label>
            <textarea
              value={form.rationale}
              onChange={(e) => set("rationale", e.target.value)}
              rows={2}
              className="textarea textarea-bordered w-full resize-y text-sm"
            />
          </div>

          <div>
            <label className="label text-sm pb-1">CAD URL</label>
            <input
              type="text"
              value={form.cad_url}
              onChange={(e) => set("cad_url", e.target.value)}
              className="input input-bordered input-sm w-full font-mono"
            />
          </div>

          <div>
            <label className="label text-sm pb-1">Datasheet URL</label>
            <input
              type="text"
              value={form.datasheet_url}
              onChange={(e) => set("datasheet_url", e.target.value)}
              className="input input-bordered input-sm w-full font-mono"
            />
          </div>

          <div>
            <label className="label text-sm pb-1">
              Processes{" "}
              <span className="text-base-content/40">(comma-separated)</span>
            </label>
            <input
              type="text"
              value={listText.processes}
              onChange={(e) =>
                setListText((prev) => ({ ...prev, processes: e.target.value }))
              }
              placeholder="CNC 3-Axis, Waterjet"
              className="input input-bordered input-sm w-full"
            />
          </div>

          <div>
            <label className="label text-sm pb-1">
              Fasteners{" "}
              <span className="text-base-content/40">(comma-separated)</span>
            </label>
            <input
              type="text"
              value={listText.fasteners}
              onChange={(e) =>
                setListText((prev) => ({ ...prev, fasteners: e.target.value }))
              }
              placeholder="M6x1.0 Bolt x4, M6 Nyloc x4"
              className="input input-bordered input-sm w-full"
            />
          </div>

          <div>
            <label className="label text-sm pb-1">
              Certifications{" "}
              <span className="text-base-content/40">(comma-separated)</span>
            </label>
            <input
              type="text"
              value={listText.certifications}
              onChange={(e) =>
                setListText((prev) => ({
                  ...prev,
                  certifications: e.target.value,
                }))
              }
              placeholder="UL94 V-0"
              className="input input-bordered input-sm w-full"
            />
          </div>

          {error && (
            <div className="alert alert-error py-2 text-sm">
              <span>{error}</span>
            </div>
          )}
        </div>

        <div className="modal-action">
          {part && (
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
            {part ? "Save changes" : "Add part"}
          </button>
        </div>
      </div>
      <div className="modal-backdrop" onClick={onClose} />
    </div>,
    document.body,
  );
}
