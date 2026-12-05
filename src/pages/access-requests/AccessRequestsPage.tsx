import { useEffect, useState } from "react";
import {
  approveAccessRequest,
  deleteAccessRequest,
  getAccessRequests,
  isUserApproved,
  safePhotoUrl,
  type AccessRequest,
} from "../../lib/accessRequests";
import { isAdmin, isValidUsername, type Department } from "../../lib/auth";
import { DEPARTMENT_DISPLAY } from "../../lib/departments";
import { useAuth } from "../../lib/authContext";
import { SortableTh } from "../../components/SortableTh";
import { useSort } from "../../lib/useSort";

const DEPARTMENTS: Department[] = [
  "dynamics",
  "cha6aero",
  "powtelec",
  "software",
  "teamleader",
  "mechtechdir",
  "electechdir",
  "marketing",
  "management",
];

export default function AccessRequestsPage() {
  const auth = useAuth();
  const [requests, setRequests] = useState<AccessRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<AccessRequest | null>(null);
  const [existingUser, setExistingUser] = useState<{
    department: string;
  } | null>(null);
  const [username, setUsername] = useState("");
  const [department, setDepartment] = useState<Department>("dynamics");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function reload() {
    setRequests(await getAccessRequests());
    setLoading(false);
  }

  const { sorted, sortKey, sortDir, toggleSort } = useSort<AccessRequest>(
    requests,
    (request, key) =>
      key === "createdAt"
        ? request.createdAt.getTime()
        : request[key as keyof AccessRequest],
  );

  useEffect(() => {
    void reload().catch((err) => {
      setError(err instanceof Error ? err.message : String(err));
      setLoading(false);
    });
  }, []);

  function openApproval(request: AccessRequest) {
    setSelected(request);
    setUsername("");
    setDepartment("dynamics");
    setError(null);
    setExistingUser(null);
    void isUserApproved(request.email).then((status) => {
      if (status.approved) {
        setExistingUser({ department: status.department ?? "unknown" });
      }
    });
  }

  async function approve() {
    if (!selected || !isValidUsername(username) || busy) return;
    setBusy(true);
    setError(null);
    try {
      await approveAccessRequest(selected, username, department);
      setSelected(null);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function discard(request: AccessRequest) {
    if (!window.confirm(`Discard the access request for ${request.email}?`))
      return;
    setError(null);
    try {
      await deleteAccessRequest(request.id);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  const canAccess =
    auth.state === "authorized" && isAdmin(auth.profile.department);
  if (!canAccess) return null;

  return (
    <div className="max-w-full space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="hazard-stripes h-6 w-10 shrink-0" aria-hidden />
        <div>
          <h1 className="text-3xl font-semibold">Access Requests</h1>
          <p className="text-sm italic text-base-content/50">
            Approve or discard sign-in requests.
          </p>
        </div>
        <span className="badge badge-outline badge-info">
          {loading ? "—" : requests.length} pending
        </span>
      </div>
      {error && (
        <div className="alert alert-error py-2 text-sm">
          <span>{error}</span>
        </div>
      )}
      <div className="card overflow-hidden rounded-box border border-base-300 bg-base-100">
        <div className="card-body">
          {loading ? (
            <p className="text-sm text-base-content/50">Loading requests…</p>
          ) : requests.length === 0 ? (
            <p className="text-sm text-base-content/50">
              No pending access requests.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="table table-zebra">
                <thead>
                  <tr>
                    <SortableTh
                      label="Applicant"
                      sortKey="name"
                      activeKey={sortKey}
                      direction={sortDir}
                      onSort={toggleSort}
                    />
                    <SortableTh
                      label="Email"
                      sortKey="email"
                      activeKey={sortKey}
                      direction={sortDir}
                      onSort={toggleSort}
                    />
                    <SortableTh
                      label="Code"
                      sortKey="code"
                      activeKey={sortKey}
                      direction={sortDir}
                      onSort={toggleSort}
                    />
                    <SortableTh
                      label="Requested"
                      sortKey="createdAt"
                      activeKey={sortKey}
                      direction={sortDir}
                      onSort={toggleSort}
                    />
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {sorted.map((request) => {
                    const photo = safePhotoUrl(request.photoURL);
                    return (
                      <tr key={request.id}>
                        <td>
                          <div className="flex items-center gap-3">
                            {photo ? (
                              <img
                                src={photo}
                                alt=""
                                referrerPolicy="no-referrer"
                                loading="lazy"
                                className="size-9 rounded-full object-cover"
                              />
                            ) : (
                              <div className="grid size-9 place-items-center rounded-full bg-primary/15 font-medium">
                                {(request.name || request.email)
                                  .slice(0, 1)
                                  .toUpperCase()}
                              </div>
                            )}
                            <span className="font-medium">
                              {request.name || "Name unavailable"}
                            </span>
                          </div>
                        </td>
                        <td className="font-mono text-sm">{request.email}</td>
                        <td className="font-mono">{request.code || "—"}</td>
                        <td className="whitespace-nowrap">
                          {request.createdAt.getTime()
                            ? request.createdAt.toLocaleDateString()
                            : "—"}
                        </td>
                        <td className="whitespace-nowrap text-right">
                          <button
                            className="btn btn-primary btn-xs"
                            onClick={() => openApproval(request)}
                          >
                            Approve
                          </button>
                          <button
                            className="btn btn-ghost btn-xs text-error"
                            onClick={() => void discard(request)}
                          >
                            Discard
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
      {selected && (
        <div className="modal modal-open" data-theme="meganinho">
          <div className="modal-box text-base-content">
            <h2 className="text-lg font-bold">Approve access</h2>
            <p className="mt-2 text-sm text-base-content/60">
              {selected.name || "Applicant"} · {selected.email}
            </p>
            {existingUser && (
              <div className="alert alert-warning py-2 text-sm mt-3">
                <span>
                  This email is already assigned to department{" "}
                  <strong>{existingUser.department}</strong>. Approval will
                  overwrite this record. Discard the request instead.
                </span>
              </div>
            )}
            <div className="space-y-4 py-4">
              <div>
                <label className="label pb-1 text-sm">Team username *</label>
                <input
                  className="input input-bordered input-sm w-full"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="PascalCaseName"
                />
                <p className="mt-1 text-xs text-base-content/50">
                  No spaces; each word starts with a capital letter.
                </p>
              </div>
              <div>
                <label className="label pb-1 text-sm">Department *</label>
                <select
                  className="select select-bordered select-sm w-full"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value as Department)}
                >
                  {DEPARTMENTS.map((value) => (
                    <option key={value} value={value}>
                      {DEPARTMENT_DISPLAY[value]}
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
              <button
                className="btn btn-ghost"
                onClick={() => setSelected(null)}
                disabled={busy}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={() => void approve()}
                disabled={
                  !isValidUsername(username) || busy || existingUser !== null
                }
              >
                {busy && (
                  <span className="loading loading-spinner loading-xs" />
                )}
                Approve
              </button>
            </div>
          </div>
          <div
            className="modal-backdrop"
            onClick={() => {
              if (!busy) setSelected(null);
            }}
          />
        </div>
      )}
    </div>
  );
}
