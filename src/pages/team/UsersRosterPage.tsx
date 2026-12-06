import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../../lib/authContext";
import { isAdmin } from "../../lib/auth";
import { getUsers, type RosterUser } from "../../lib/users";
import { syncMembers } from "../../lib/members";
import { safePhotoUrl } from "../../lib/accessRequests";
import { DEPARTMENT_DISPLAY, departmentDisplay } from "../../lib/departments";
import { SortableTh } from "../../components/SortableTh";
import { useSort } from "../../lib/useSort";

const DEPT_ORDER = [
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

type View = "list" | "grouped";

interface MemberRowProps {
  user: RosterUser;
  showEmail: boolean;
}

function MemberAvatar({ user }: { user: RosterUser }) {
  const photo = safePhotoUrl(user.photoURL);
  if (photo) {
    return (
      <img
        src={photo}
        alt=""
        referrerPolicy="no-referrer"
        loading="lazy"
        className="size-9 rounded-full object-cover"
      />
    );
  }
  return (
    <div className="grid size-9 place-items-center rounded-full bg-primary/15 font-medium">
      {(user.username || user.email).slice(0, 1).toUpperCase()}
    </div>
  );
}

function MemberRow({ user, showEmail }: MemberRowProps) {
  return (
    <div className="flex items-center gap-3">
      <MemberAvatar user={user} />
      <span className="font-medium">{user.username || "Unknown"}</span>
      {showEmail && (
        <span className="ml-auto font-mono text-sm text-base-content/60">
          {user.email || "—"}
        </span>
      )}
    </div>
  );
}

export default function UsersRosterPage() {
  const auth = useAuth();
  const [users, setUsers] = useState<RosterUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<View>("list");
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const showEmail =
    auth.state === "authorized" &&
    (isAdmin(auth.profile.department) ||
      auth.profile.department === "management");
  const canListRoster = showEmail;
  const canSyncMembers =
    auth.state === "authorized" && isAdmin(auth.profile.department);

  async function handleSyncMembers() {
    if (!canSyncMembers || syncing) return;
    if (users.length === 0) {
      setSyncMessage("Roster is empty — nothing to sync.");
      return;
    }
    setSyncing(true);
    setSyncMessage(null);
    try {
      await syncMembers(users);
      setSyncMessage("Members mirror updated.");
    } catch {
      setSyncMessage("Could not update the members mirror.");
    } finally {
      setSyncing(false);
    }
  }

  useEffect(() => {
    if (!canListRoster) {
      setUsers([]);
      setError(
        "Roster is currently restricted to Software, Team Leader, Technical Director and Management members.",
      );
      setLoading(false);
      return;
    }
    let cancelled = false;
    getUsers()
      .then((list) => {
        if (cancelled) return;
        setUsers(list);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setError("Could not load the team roster.");
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [canListRoster]);

  const groups = useMemo(() => {
    const byDept = new Map<string, RosterUser[]>();
    for (const user of users) {
      const bucket = DEPARTMENT_DISPLAY[user.department]
        ? user.department
        : "__other__";
      const list = byDept.get(bucket);
      if (list) list.push(user);
      else byDept.set(bucket, [user]);
    }
    const result: { key: string; label: string; members: RosterUser[] }[] = [];
    for (const dept of DEPT_ORDER) {
      const members = byDept.get(dept);
      if (members && members.length > 0) {
        result.push({ key: dept, label: departmentDisplay(dept), members });
      }
    }
    const others = byDept.get("__other__");
    if (others && others.length > 0) {
      result.push({ key: "__other__", label: "Other", members: others });
    }
    return result;
  }, [users]);

  const { sorted, sortKey, sortDir, toggleSort } = useSort<RosterUser>(
    users,
    (user, key) =>
      key === "department"
        ? departmentDisplay(user.department)
        : user[key as keyof RosterUser],
  );

  return (
    <div className="max-w-full space-y-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex items-center gap-3">
          <div className="hazard-stripes h-6 w-10 shrink-0" aria-hidden />
          <div>
            <h1 className="text-3xl font-semibold">Team roster</h1>
            <p className="text-sm italic text-base-content/50">
              Everyone on the team and their department.
            </p>
          </div>
        </div>
      </div>

      <div role="tablist" className="tabs tabs-box">
        <button
          role="tab"
          aria-selected={view === "list"}
          className={"tab " + (view === "list" ? "tab-active" : "")}
          onClick={() => setView("list")}
        >
          List
        </button>
        <button
          role="tab"
          aria-selected={view === "grouped"}
          className={"tab " + (view === "grouped" ? "tab-active" : "")}
          onClick={() => setView("grouped")}
        >
          Departments
        </button>
        {canSyncMembers && (
          <button
            className="btn btn-outline btn-sm ml-auto self-center"
            onClick={() => void handleSyncMembers()}
            disabled={
              syncing || loading || error !== null || users.length === 0
            }
            title="Rewrite the members mirror from this roster (adds missing, prunes stale)"
          >
            {syncing ? "Syncing…" : "Sync members"}
          </button>
        )}
      </div>

      {syncMessage && (
        <div
          role="status"
          className={
            "alert py-2 text-sm " +
            (syncMessage.startsWith("Could not")
              ? "alert-error"
              : "alert-success")
          }
        >
          <span>{syncMessage}</span>
        </div>
      )}

      {error ? (
        <div role="alert" className="alert alert-error">
          <span>{error}</span>
          <button
            className="btn btn-sm btn-outline"
            onClick={() => location.reload()}
          >
            Retry
          </button>
        </div>
      ) : view === "list" ? (
        <div className="card bg-base-100 border border-base-300 rounded-box overflow-hidden">
          <div className="card-body">
            <div className="mt-3 overflow-x-auto">
              <table className="table table-zebra table-sm">
                <thead>
                  <tr>
                    <SortableTh
                      label="Member"
                      sortKey="username"
                      activeKey={sortKey}
                      direction={sortDir}
                      onSort={toggleSort}
                    />
                    <SortableTh
                      label="Department"
                      sortKey="department"
                      activeKey={sortKey}
                      direction={sortDir}
                      onSort={toggleSort}
                    />
                    {showEmail && (
                      <SortableTh
                        label="Email"
                        sortKey="email"
                        activeKey={sortKey}
                        direction={sortDir}
                        onSort={toggleSort}
                      />
                    )}
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td
                        colSpan={showEmail ? 3 : 2}
                        className="text-center text-base-content/50"
                      >
                        Loading…
                      </td>
                    </tr>
                  ) : users.length === 0 ? (
                    <tr>
                      <td
                        colSpan={showEmail ? 3 : 2}
                        className="text-center text-base-content/50"
                      >
                        No team members found.
                      </td>
                    </tr>
                  ) : (
                    sorted.map((user) => (
                      <tr key={user.docId}>
                        <td>
                          <MemberRow user={user} showEmail={false} />
                        </td>
                        <td>{departmentDisplay(user.department)}</td>
                        {showEmail && (
                          <td className="font-mono text-sm">
                            {user.email || "—"}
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
      ) : (
        <div className="space-y-4">
          {loading ? (
            <div className="card bg-base-100 border border-base-300 rounded-box">
              <div className="card-body text-center text-base-content/50">
                Loading…
              </div>
            </div>
          ) : groups.length === 0 ? (
            <div className="card bg-base-100 border border-base-300 rounded-box">
              <div className="card-body text-center text-base-content/50">
                No team members found.
              </div>
            </div>
          ) : (
            groups.map((group) => (
              <div
                key={group.key}
                className="card bg-base-100 border border-base-300 rounded-box"
              >
                <div className="card-body">
                  <div className="flex items-center gap-2">
                    <h2 className="card-title text-lg">{group.label}</h2>
                    <span className="badge badge-sm badge-ghost">
                      {group.members.length}
                    </span>
                  </div>
                  <div className="mt-2 space-y-3">
                    {group.members.map((user) => (
                      <MemberRow
                        key={user.docId}
                        user={user}
                        showEmail={showEmail}
                      />
                    ))}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
