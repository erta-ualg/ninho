import { useEffect, useState } from "react";
import {
  addMediaAsset,
  ASSET_KINDS,
  deleteMediaAsset,
  getMediaAssets,
  type AssetKind,
  type MediaAsset,
} from "../../lib/mediaAssets";
import { canEditMarketing } from "../../lib/auth";
import { useAuth } from "../../lib/authContext";
import { safeHref } from "../../lib/url";
import { SortableTh } from "../../components/SortableTh";
import { useSort } from "../../lib/useSort";

export default function MediaPage() {
  const auth = useAuth();
  const editable =
    auth.state === "authorized" && canEditMarketing(auth.profile.department);
  const [rows, setRows] = useState<MediaAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [kind, setKind] = useState<AssetKind>("photo");
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reload = () =>
    getMediaAssets()
      .then(setRows)
      .finally(() => setLoading(false));
  useEffect(() => {
    void reload();
  }, []);
  const { sorted, sortKey, sortDir, toggleSort } = useSort<MediaAsset>(
    rows,
    (asset, key) =>
      key === "createdAt"
        ? asset.createdAt.getTime()
        : asset[key as keyof MediaAsset],
  );
  async function addAsset() {
    if (!name.trim() || !url.trim() || !editable || auth.state !== "authorized")
      return;
    setBusy(true);
    setError(null);
    try {
      await addMediaAsset(
        { name: name.trim(), kind, url: url.trim() },
        auth.profile.username,
      );
      setName("");
      setUrl("");
      await reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }
  async function remove(asset: MediaAsset) {
    if (!window.confirm(`Delete ${asset.name}?`)) return;
    setError(null);
    try {
      await deleteMediaAsset(asset.id);
      await reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }
  return (
    <div className="max-w-full space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="hazard-stripes h-6 w-10 shrink-0" aria-hidden />
        <div>
          <h1 className="text-3xl font-semibold">Media</h1>
          <p className="text-sm italic text-base-content/50">
            Shared links to logos, photos, videos, and documents.
          </p>
        </div>
      </div>
      {error && (
        <div className="alert alert-error py-2 text-sm">
          <span>{error}</span>
        </div>
      )}
      {editable && (
        <div className="card border border-base-300 bg-base-100">
          <div className="card-body">
            <h2 className="card-title text-lg">Add asset link</h2>
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="label pb-1 text-sm">Name</label>
                <input
                  className="input input-bordered input-sm w-full max-w-xs"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Team photo"
                />
              </div>
              <div>
                <label className="label pb-1 text-sm">URL</label>
                <input
                  type="url"
                  className="input input-bordered input-sm w-full max-w-xs"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://…"
                />
              </div>
              <div>
                <label className="label pb-1 text-sm">Kind</label>
                <select
                  className="select select-bordered select-sm"
                  value={kind}
                  onChange={(e) => setKind(e.target.value as AssetKind)}
                >
                  {ASSET_KINDS.map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
              </div>
              <button
                className="btn btn-primary btn-sm"
                disabled={!name.trim() || !url.trim() || busy}
                onClick={() => void addAsset()}
              >
                {busy && (
                  <span className="loading loading-spinner loading-xs" />
                )}
                Add
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="card overflow-hidden rounded-box border border-base-300 bg-base-100">
        <div className="card-body">
          <h2 className="card-title text-lg">All assets</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="table table-zebra table-sm">
              <thead>
                <tr>
                  <SortableTh
                    label="Name"
                    sortKey="name"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={toggleSort}
                  />
                  <SortableTh
                    label="Kind"
                    sortKey="kind"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={toggleSort}
                  />
                  <SortableTh
                    label="Uploaded by"
                    sortKey="uploadedBy"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={toggleSort}
                  />
                  <SortableTh
                    label="Date"
                    sortKey="createdAt"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={toggleSort}
                  />
                  {editable && <th />}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan={editable ? 5 : 4}
                      className="text-center text-base-content/50"
                    >
                      Loading…
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={editable ? 5 : 4}
                      className="text-center text-base-content/50"
                    >
                      No assets found.
                    </td>
                  </tr>
                ) : (
                  sorted.map((asset) => (
                    <tr key={asset.id}>
                      <td>
                        <a
                          className="link link-primary font-medium"
                          href={safeHref(asset.url)}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {asset.name}
                        </a>
                      </td>
                      <td>{asset.kind}</td>
                      <td>{asset.uploadedBy || "—"}</td>
                      <td>
                        {asset.createdAt.getTime()
                          ? asset.createdAt.toLocaleDateString()
                          : "—"}
                      </td>
                      {editable && (
                        <td className="text-right">
                          <button
                            className="btn btn-ghost btn-xs text-error"
                            onClick={() => void remove(asset)}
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
    </div>
  );
}
