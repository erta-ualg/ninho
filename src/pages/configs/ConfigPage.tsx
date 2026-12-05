import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "../../lib/authContext";
import { getParts, type Part } from "../../lib/parts";
import { getLatestCommit } from "../../lib/testRuns";
import {
  CONFIG_NAMES,
  getBothConfigs,
  updateConfig,
  type CarConfig,
  type ConfigSlug,
} from "../../lib/configs";
import { CONFIG_TEMPLATE, type ConfigParamDef } from "../../lib/configTemplate";
import { formatSigned, numericDelta, zeroDelta } from "../../lib/configDelta";

type ConfigPageProps = {
  page: string;
};

function SlugOf(page: string): ConfigSlug {
  return page === "config-real" ? "real" : "theoretical";
}

function formatDate(d: Date): string {
  if (d.getTime() === 0) return "";
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function ConfigPage({ page }: ConfigPageProps) {
  const slug = SlugOf(page);
  const ownName = CONFIG_NAMES[slug];
  const otherName = CONFIG_NAMES[slug === "real" ? "theoretical" : "real"];
  const auth = useAuth();
  const username = auth.state === "authorized" ? auth.profile.username : "";

  const [config, setConfig] = useState<CarConfig | null>(null);
  const [other, setOther] = useState<CarConfig | null>(null);
  const [parts, setParts] = useState<Part[]>([]);
  const [latestCommit, setLatestCommit] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [draftValues, setDraftValues] = useState<
    Record<string, { value: string; note: string }>
  >({});
  const [draftExtras, setDraftExtras] = useState<
    {
      id: string;
      name: string;
      unit: string;
      value: string;
      note: string;
    }[]
  >([]);
  const [draftParts, setDraftParts] = useState<string[]>([]);
  const [draftNotes, setDraftNotes] = useState("");
  const [partsQuery, setPartsQuery] = useState("");
  const [saving, setSaving] = useState(false);

  const filteredParts = useMemo(() => {
    const q = partsQuery.trim().toLowerCase();
    const match = parts.filter(
      (p) =>
        !q ||
        p.id.toLowerCase().includes(q) ||
        p.displayName.toLowerCase().includes(q) ||
        p.system.toLowerCase().includes(q),
    );
    return match.slice(0, 60);
  }, [parts, partsQuery]);

  const load = useCallback(
    (isCancelled?: () => boolean) => {
      setLoading(true);
      setError(null);
      Promise.all([getBothConfigs(), getParts(), getLatestCommit(ownName)])
        .then(([both, partList, commit]) => {
          if (isCancelled?.()) return;
          setConfig(both[slug]);
          setOther(both[slug === "real" ? "theoretical" : "real"]);
          setParts(partList);
          setLatestCommit(commit);
          setLoading(false);
        })
        .catch((err) => {
          if (isCancelled?.()) return;
          setError(err instanceof Error ? err.message : String(err));
          setLoading(false);
        });
    },
    [slug, ownName],
  );

  useEffect(() => {
    let cancelled = false;
    load(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [load]);

  const partById = useMemo(() => new Map(parts.map((p) => [p.id, p])), [parts]);
  const installedParts = useMemo(
    () =>
      (config?.parts ?? [])
        .map((id) => partById.get(id))
        .filter((p): p is Part => Boolean(p)),
    [config, partById],
  );

  function inlineDelta(param: ConfigParamDef): string | null {
    if (!config || !other) return null;
    const mine = config.values[param.id]?.value ?? "";
    const theirs = other.values[param.id]?.value ?? "";
    const d = numericDelta(mine, theirs);
    if (!d || zeroDelta(d)) return null;
    const unit = param.unit ? ` ${param.unit}` : "";
    return `${formatSigned(d.abs)}${unit} vs ${otherName}`;
  }

  function startEditing() {
    if (!config) return;
    setDraftValues(
      Object.fromEntries(
        Object.entries(config.values).map(([k, v]) => [k, { ...v }]),
      ),
    );
    setDraftExtras(config.extras.map((e) => ({ ...e })));
    setDraftParts([...config.parts]);
    setDraftNotes(config.notes);
    setEditing(true);
  }

  function setDraftValue(id: string, field: "value" | "note", value: string) {
    setDraftValues((prev) => {
      const cur = prev[id] ?? { value: "", note: "" };
      return { ...prev, [id]: { ...cur, [field]: value } };
    });
  }

  function setExtra(
    id: string,
    field: "name" | "unit" | "value" | "note",
    value: string,
  ) {
    setDraftExtras((prev) =>
      prev.map((e) => (e.id === id ? { ...e, [field]: value } : e)),
    );
  }

  function addExtra() {
    setDraftExtras((prev) => [
      ...prev,
      {
        id: `extra-${Date.now()}-${prev.length}`,
        name: "",
        unit: "",
        value: "",
        note: "",
      },
    ]);
  }

  function removeExtra(id: string) {
    setDraftExtras((prev) => prev.filter((e) => e.id !== id));
  }

  function togglePart(id: string) {
    setDraftParts((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  async function save() {
    if (!config) return;
    if (!username) {
      setError("You must have a username set in your profile before saving.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await updateConfig(
        slug,
        {
          values: draftValues,
          extras: draftExtras,
          parts: draftParts,
          notes: draftNotes,
        },
        username,
      );
      setEditing(false);
      setSaving(false);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-full space-y-6">
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-3xl font-bold">{ownName}</h1>
            <p className="text-sm italic text-base-content/50">
              Car configuration parameters.
            </p>
          </div>
          <div className="badge badge-outline badge-success">Config</div>
        </div>
        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body">
            <span className="loading loading-spinner loading-md" />
            <p className="text-sm text-base-content/70">
              Loading {ownName} config…
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !config) {
    return (
      <div className="max-w-full space-y-6">
        <div>
          <h1 className="text-3xl font-bold">{ownName}</h1>
          <p className="text-sm italic text-base-content/50">
            Car configuration parameters.
          </p>
        </div>
        <div className="alert alert-error">
          <span>Failed to load config: {error}</span>
        </div>
      </div>
    );
  }

  const updatedByLine = config.updatedBy
    ? `${config.updatedBy}${formatDate(config.updatedAt) ? ` · ${formatDate(config.updatedAt)}` : ""}`
    : "no updates yet";

  if (!editing) {
    return (
      <div className="max-w-full space-y-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <div className="flex items-center gap-3">
            <div>
              <h1 className="text-3xl font-bold">{config.name}</h1>
              <p className="text-sm italic text-base-content/50">
                Car configuration parameters.
              </p>
            </div>
            <div className="badge badge-outline badge-success">Config</div>
          </div>
          <button className="btn btn-primary btn-sm" onClick={startEditing}>
            Edit
          </button>
        </div>

        <div className="flex flex-wrap gap-2 text-sm text-base-content/70">
          <span>
            <span className="font-mono">Last update:</span> {updatedByLine}
          </span>
          <span className="badge badge-outline badge-neutral font-mono">
            Latest commit {latestCommit ? latestCommit.slice(0, 7) : "—"}
          </span>
        </div>

        <div className="space-y-6">
          {CONFIG_TEMPLATE.map((section) => (
            <div
              key={section.id}
              className="card bg-base-100 border border-base-300 rounded-box"
            >
              <div className="card-body">
                <div className="flex items-center gap-2">
                  <h2 className="card-title text-lg">{section.title}</h2>
                  {section.systemCode && (
                    <span className="badge badge-ghost badge-sm font-mono">
                      {section.systemCode}
                    </span>
                  )}
                </div>
                <ul className="mt-2 divide-y divide-base-200">
                  {section.params.map((param) => {
                    const entry = config.values[param.id];
                    const value = entry?.value ?? "";
                    const note = entry?.note ?? "";
                    const delta = inlineDelta(param);
                    return (
                      <li
                        key={param.id}
                        className="flex items-start justify-between gap-4 py-2.5"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium">
                            {param.name}
                          </div>
                          {note && (
                            <div className="mt-0.5 text-xs text-base-content/50">
                              {note}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-right">
                          {delta && (
                            <span className="badge badge-outline badge-neutral font-mono">
                              {delta}
                            </span>
                          )}
                          <div className="font-mono text-sm text-base-content">
                            {value ? (
                              value
                            ) : (
                              <span className="text-base-content/40">—</span>
                            )}
                            {value && param.unit ? (
                              <span className="ml-1 text-base-content/50">
                                {param.unit}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          ))}

          {config.extras.length > 0 && (
            <div className="card bg-base-100 border border-base-300 rounded-box">
              <div className="card-body">
                <h2 className="card-title text-lg">Additional specs</h2>
                <ul className="mt-2 divide-y divide-base-200">
                  {config.extras.map((extra) => (
                    <li
                      key={extra.id}
                      className="flex items-start justify-between gap-4 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium">{extra.name}</div>
                        {extra.note && (
                          <div className="mt-0.5 text-xs text-base-content/50">
                            {extra.note}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-right">
                        <div className="font-mono text-sm text-base-content">
                          {extra.value ? (
                            extra.value
                          ) : (
                            <span className="text-base-content/40">—</span>
                          )}
                          {extra.value && extra.unit ? (
                            <span className="ml-1 text-base-content/50">
                              {extra.unit}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          <div className="card bg-base-100 border border-base-300 rounded-box">
            <div className="card-body">
              <h2 className="card-title text-lg">
                Installed parts
                <span className="badge badge-outline badge-neutral badge-sm">
                  {installedParts.length}
                </span>
              </h2>
              {installedParts.length === 0 ? (
                <p className="text-sm text-base-content/60">
                  No installed parts yet.
                </p>
              ) : (
                <ul className="mt-2 divide-y divide-base-200">
                  {installedParts.map((part) => (
                    <li
                      key={part.id}
                      className="flex items-center justify-between gap-4 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="badge badge-ghost badge-xs font-mono">
                            {part.system_code}
                          </span>
                          <span className="text-sm font-medium">
                            {part.displayName}
                          </span>
                        </div>
                        <div className="font-mono text-[11px] text-base-content/50">
                          {part.id}
                        </div>
                      </div>
                      <div className="font-mono text-sm text-base-content/70">
                        ×{part.qty_per_car}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="card bg-base-100 border border-base-300 rounded-box">
            <div className="card-body">
              <h2 className="card-title text-lg">Notes</h2>
              {config.notes ? (
                <p className="whitespace-pre-wrap text-sm text-base-content/70">
                  {config.notes}
                </p>
              ) : (
                <p className="text-sm text-base-content/60">No notes yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-full space-y-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-3xl font-bold">{config.name}</h1>
            <p className="text-sm italic text-base-content/50">
              Car configuration parameters.
            </p>
          </div>
          <div className="badge badge-outline badge-success">Config</div>
        </div>
        <div className="flex items-center gap-2">
          <button
            className="btn btn-primary btn-sm"
            onClick={() => void save()}
            disabled={saving}
          >
            {saving && <span className="loading loading-spinner loading-xs" />}
            Save
          </button>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => setEditing(false)}
            disabled={saving}
          >
            Cancel
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-error">
          <span>Failed to save: {error}</span>
        </div>
      )}

      <div className="space-y-6">
        {CONFIG_TEMPLATE.map((section) => (
          <div
            key={section.id}
            className="card bg-base-100 border border-base-300 rounded-box"
          >
            <div className="card-body">
              <div className="flex items-center gap-2">
                <h2 className="card-title text-lg">{section.title}</h2>
                {section.systemCode && (
                  <span className="badge badge-ghost badge-sm font-mono">
                    {section.systemCode}
                  </span>
                )}
              </div>
              <ul className="mt-2 divide-y divide-base-200">
                {section.params.map((param) => {
                  const entry = draftValues[param.id] ?? {
                    value: "",
                    note: "",
                  };
                  return (
                    <li
                      key={param.id}
                      className="grid gap-2 py-2.5 sm:grid-cols-[1fr_auto_auto]"
                    >
                      <div>
                        <div className="text-sm font-medium">{param.name}</div>
                        <input
                          type="text"
                          className="input input-bordered input-sm w-full max-w-md mt-1"
                          placeholder="Note (optional)"
                          value={entry.note}
                          onChange={(e) =>
                            setDraftValue(param.id, "note", e.target.value)
                          }
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          className="input input-bordered input-sm w-36 text-right font-mono"
                          placeholder="—"
                          value={entry.value}
                          onChange={(e) =>
                            setDraftValue(param.id, "value", e.target.value)
                          }
                        />
                        {param.unit && (
                          <span className="w-14 text-xs text-base-content/50">
                            {param.unit}
                          </span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        ))}

        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body">
            <div className="flex items-center justify-between gap-3">
              <h2 className="card-title text-lg">Additional specs</h2>
              <button className="btn btn-ghost btn-sm" onClick={addExtra}>
                Add line
              </button>
            </div>
            {draftExtras.length === 0 ? (
              <p className="text-sm text-base-content/60">
                No extra lines in this config. Add one to list a spec not in the
                shared template.
              </p>
            ) : (
              <ul className="mt-2 space-y-3">
                {draftExtras.map((extra, i) => (
                  <li
                    key={extra.id}
                    className="space-y-2 rounded-box border border-base-200 p-3"
                  >
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        className="input input-bordered input-sm"
                        placeholder="Name (e.g. Ride height front)"
                        value={extra.name}
                        onChange={(e) =>
                          setExtra(extra.id, "name", e.target.value)
                        }
                      />
                      <input
                        type="text"
                        className="input input-bordered input-sm"
                        placeholder="Unit (e.g. mm, optional)"
                        value={extra.unit}
                        onChange={(e) =>
                          setExtra(extra.id, "unit", e.target.value)
                        }
                      />
                    </div>
                    <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                      <input
                        type="text"
                        className="input input-bordered input-sm w-full"
                        placeholder="Note (optional)"
                        value={extra.note}
                        onChange={(e) =>
                          setExtra(extra.id, "note", e.target.value)
                        }
                      />
                      <input
                        type="text"
                        className="input input-bordered input-sm w-36 text-right font-mono"
                        placeholder="Value"
                        value={extra.value}
                        onChange={(e) =>
                          setExtra(extra.id, "value", e.target.value)
                        }
                      />
                    </div>
                    <button
                      className="btn btn-ghost btn-xs text-error"
                      onClick={() => removeExtra(extra.id)}
                    >
                      Remove
                    </button>
                    {i + 1 < draftExtras.length && (
                      <span className="sr-only">separator</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body">
            <h2 className="card-title text-lg">
              Installed parts
              <span className="badge badge-outline badge-neutral badge-sm">
                {draftParts.length}
              </span>
            </h2>
            <label className="input input-bordered flex items-center gap-2 max-w-md">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                strokeLinejoin="round"
                strokeLinecap="round"
                strokeWidth="2"
                fill="none"
                stroke="currentColor"
                className="size-4 shrink-0 opacity-50"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.35-4.35" />
              </svg>
              <input
                type="text"
                className="grow"
                placeholder="Search parts…"
                value={partsQuery}
                onChange={(e) => setPartsQuery(e.target.value)}
              />
            </label>

            <div className="mt-3 grid gap-2 lg:grid-cols-2">
              {filteredParts.map((part) => {
                const added = draftParts.includes(part.id);
                return (
                  <button
                    key={part.id}
                    type="button"
                    className={
                      "flex items-center justify-between gap-3 rounded-box border px-3 py-2 text-left transition-all " +
                      (added
                        ? "border-primary bg-primary/10"
                        : "border-base-300 hover:border-base-content/30")
                    }
                    onClick={() => togglePart(part.id)}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="badge badge-ghost badge-xs font-mono">
                          {part.system_code}
                        </span>
                        <span className="truncate text-sm font-medium">
                          {part.displayName}
                        </span>
                      </div>
                      <div className="font-mono text-[11px] text-base-content/50">
                        {part.id}
                      </div>
                    </div>
                    <span
                      className={
                        "badge badge-sm " +
                        (added ? "badge-primary" : "badge-ghost")
                      }
                    >
                      {added ? "On" : "Off"}
                    </span>
                  </button>
                );
              })}
            </div>
            {parts.length > 60 && (
              <p className="mt-2 text-xs text-base-content/50">
                Showing up to 60 parts — narrow the search to pick more.
              </p>
            )}
          </div>
        </div>

        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body">
            <h2 className="card-title text-lg">Notes</h2>
            <textarea
              className="textarea textarea-bordered w-full"
              rows={4}
              placeholder="Free-form notes about this config…"
              value={draftNotes}
              onChange={(e) => setDraftNotes(e.target.value)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
