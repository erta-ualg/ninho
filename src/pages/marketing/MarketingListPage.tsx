import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { SortableTh } from "../../components/SortableTh";
import { useSort, type SortDirection } from "../../lib/useSort";

export type MarketingField = {
  key: string;
  label: string;
  type?: "text" | "date" | "time" | "number" | "textarea" | "select";
  options?: readonly string[];
  required?: boolean;
  placeholder?: string;
};

type Row = { id: string };

type Props<T extends Row> = {
  title: string;
  description: string;
  rows: T[];
  loading: boolean;
  editable: boolean;
  fields: readonly MarketingField[];
  columns: readonly { key: string; label: string }[];
  empty: Record<string, string | number>;
  getSearchText: (row: T) => string;
  formatCell?: (row: T, key: string) => ReactNode;
  header?: ReactNode;
  defaultSort?: { key: string; dir: SortDirection };
  checkDuplicate?: (values: Record<string, string | number>) => T | null;
  onSave: (values: Record<string, string | number>, row?: T) => Promise<void>;
  onDelete: (row: T) => Promise<void>;
};

export default function MarketingListPage<T extends Row>({
  title,
  description,
  rows,
  loading,
  editable,
  fields,
  columns,
  empty,
  getSearchText,
  formatCell,
  header,
  defaultSort,
  checkDuplicate,
  onSave,
  onDelete,
}: Props<T>) {
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<T | null>(null);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [duplicate, setDuplicate] = useState<{
    row: T;
    values: Record<string, string | number>;
  } | null>(null);
  const filtered = rows.filter((row) =>
    getSearchText(row).toLowerCase().includes(query.trim().toLowerCase()),
  );
  const { sorted, sortKey, sortDir, toggleSort } = useSort<T>(
    filtered,
    (row, key) => (row as Record<string, unknown>)[key],
    defaultSort?.key ?? "",
    defaultSort?.dir ?? "asc",
  );

  async function doSave(values: Record<string, string | number>) {
    setBusy(true);
    setError(null);
    try {
      await onSave(values, editing ?? undefined);
      setAdding(false);
      setEditing(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function save(values: Record<string, string | number>) {
    if (!editing && checkDuplicate) {
      const match = checkDuplicate(values);
      if (match) {
        setError(null);
        setDuplicate({ row: match, values });
        return;
      }
    }
    await doSave(values);
  }

  async function remove(row: T) {
    if (
      !window.confirm(
        `Delete ${String((row as Record<string, unknown>)[columns[0]?.key] ?? "this item")}?`,
      )
    )
      return;
    setError(null);
    try {
      await onDelete(row);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <div className="max-w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="hazard-stripes h-6 w-10 shrink-0" aria-hidden />
          <div>
            <h1 className="text-3xl font-semibold">{title}</h1>
            <p className="text-sm italic text-base-content/50">{description}</p>
          </div>
        </div>
        {editable && (
          <button
            className="btn btn-primary btn-sm"
            onClick={() => {
              setError(null);
              setAdding(true);
            }}
          >
            Add
          </button>
        )}
      </div>
      {error && (
        <div className="alert alert-error py-2 text-sm">
          <span>{error}</span>
        </div>
      )}
      {header}
      <div className="card overflow-hidden rounded-box border border-base-300 bg-base-100">
        <div className="card-body">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="card-title text-lg">All records</h2>
            <input
              className="input input-bordered input-sm w-full max-w-xs"
              placeholder="Search…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="table table-zebra table-sm">
              <thead>
                <tr>
                  {columns.map((c) => (
                    <SortableTh
                      key={c.key}
                      label={c.label}
                      sortKey={c.key}
                      activeKey={sortKey}
                      direction={sortDir}
                      onSort={toggleSort}
                    />
                  ))}
                  {editable && <th />}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan={columns.length + (editable ? 1 : 0)}
                      className="text-center text-base-content/50"
                    >
                      Loading…
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={columns.length + (editable ? 1 : 0)}
                      className="text-center text-base-content/50"
                    >
                      No records found.
                    </td>
                  </tr>
                ) : (
                  sorted.map((row) => (
                    <tr key={row.id}>
                      {columns.map((c) => (
                        <td key={c.key}>
                          {formatCell
                            ? formatCell(row, c.key)
                            : String(
                                (row as Record<string, unknown>)[c.key] ?? "—",
                              )}
                        </td>
                      ))}
                      {editable && (
                        <td className="whitespace-nowrap text-right">
                          <button
                            className="btn btn-ghost btn-xs"
                            onClick={() => setEditing(row)}
                          >
                            Edit
                          </button>
                          <button
                            className="btn btn-ghost btn-xs text-error"
                            onClick={() => void remove(row)}
                          >
                            Delete
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      {(adding || editing) && (
        <MarketingForm
          fields={fields}
          initial={
            editing
              ? Object.fromEntries(
                  fields.map((f) => [
                    f.key,
                    ((editing as Record<string, unknown>)[f.key] as
                      | string
                      | number) ?? "",
                  ]),
                )
              : empty
          }
          title={editing ? `Edit ${title}` : `New ${title}`}
          busy={busy}
          error={error}
          onClose={() => {
            setAdding(false);
            setEditing(null);
            setError(null);
          }}
          onSave={(values) => void save(values)}
        />
      )}
      {duplicate && (
        <DuplicateModal
          newLabel={String(duplicate.values[columns[0]?.key] ?? "this record")}
          existingLabel={String(
            (duplicate.row as Record<string, unknown>)[columns[0]?.key] ??
              "an existing record",
          )}
          onClose={() => setDuplicate(null)}
          onUpdateExisting={() => {
            const row = duplicate.row;
            setDuplicate(null);
            setAdding(false);
            setError(null);
            setEditing(row);
          }}
          onCreateAnyway={() => {
            const values = duplicate.values;
            setDuplicate(null);
            void doSave(values);
          }}
        />
      )}
    </div>
  );
}

function DuplicateModal({
  newLabel,
  existingLabel,
  onClose,
  onUpdateExisting,
  onCreateAnyway,
}: {
  newLabel: string;
  existingLabel: string;
  onClose: () => void;
  onUpdateExisting: () => void;
  onCreateAnyway: () => void;
}) {
  return createPortal(
    <div className="modal modal-open" data-theme="meganinho">
      <div className="modal-box text-base-content">
        <h3 className="text-lg font-bold">Possible duplicate</h3>
        <p className="py-4 text-sm">
          <span className="font-semibold">{newLabel}</span> may already exist
          as <span className="font-semibold">{existingLabel}</span>. Update the
          existing record instead of creating a new one?
        </p>
        <div className="modal-action">
          <button className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-warning" onClick={onCreateAnyway}>
            Create anyway
          </button>
          <button className="btn btn-primary" onClick={onUpdateExisting}>
            Update existing record
          </button>
        </div>
      </div>
      <div className="modal-backdrop" onClick={onClose} />
    </div>,
    document.body,
  );
}

function MarketingForm({
  fields,
  initial,
  title,
  busy,
  error,
  onClose,
  onSave,
}: {
  fields: readonly MarketingField[];
  initial: Record<string, string | number>;
  title: string;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onSave: (values: Record<string, string | number>) => void;
}) {
  const [values, setValues] = useState(initial);
  useEffect(() => setValues(initial), [initial]);
  const set = (key: string, value: string | number) =>
    setValues((prev) => ({ ...prev, [key]: value }));
  return createPortal(
    <div className="modal modal-open" data-theme="meganinho">
      <div className="modal-box max-h-[90svh] overflow-y-auto text-base-content">
        <h3 className="text-lg font-bold">{title}</h3>
        <div className="space-y-3 py-4">
          {fields.map((field) => (
            <div key={field.key}>
              <label className="label pb-1 text-sm">
                {field.label}
                {field.required && " *"}
              </label>
              {field.type === "textarea" ? (
                <textarea
                  className="textarea textarea-bordered min-h-24 w-full"
                  placeholder={field.placeholder}
                  value={String(values[field.key] ?? "")}
                  onChange={(e) => set(field.key, e.target.value)}
                />
              ) : field.type === "select" ? (
                <select
                  className="select select-bordered select-sm w-full"
                  value={String(values[field.key] ?? "")}
                  onChange={(e) => set(field.key, e.target.value)}
                >
                  {field.options?.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  className="input input-bordered input-sm w-full"
                  type={field.type ?? "text"}
                  placeholder={field.placeholder}
                  value={String(values[field.key] ?? "")}
                  onChange={(e) =>
                    set(
                      field.key,
                      field.type === "number"
                        ? Number(e.target.value)
                        : e.target.value,
                    )
                  }
                />
              )}
            </div>
          ))}
          {error && (
            <div className="alert alert-error py-2 text-sm">
              <span>{error}</span>
            </div>
          )}
        </div>
        <div className="modal-action">
          <button className="btn btn-ghost" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button
            className="btn btn-primary"
            disabled={
              busy ||
              fields.some(
                (f) => f.required && !String(values[f.key] ?? "").trim(),
              )
            }
            onClick={() => onSave(values)}
          >
            {busy && <span className="loading loading-spinner loading-xs" />}
            Save
          </button>
        </div>
      </div>
      <div className="modal-backdrop" onClick={onClose} />
    </div>,
    document.body,
  );
}
