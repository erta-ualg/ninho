function CommitsPage() {
  return (
    <div className="max-w-full">
      <div className="flex items-center gap-3 mb-6">
        <div>
          <h1 className="text-3xl font-bold">Commit History</h1>
          <p className="text-sm italic text-base-content/50">
            Recent commits to the team repositories.
          </p>
        </div>
        <div className="badge badge-outline badge-info gap-1">
          <span className="size-2 rounded-full bg-info animate-pulse" />
          47 commits
        </div>
      </div>

      <div className="card bg-base-100 border border-base-300 rounded-box mb-6">
        <div className="card-body">
          <CommitFilters />
        </div>
      </div>

      <div className="flex gap-6">
        <div className="flex-1 min-w-0">
          <CommitTable />
        </div>
        <CommitDetail />
      </div>
    </div>
  );
}

const departments = [
  "Suspension",
  "Brakes",
  "Powertrain",
  "Electronics",
  "Cooling",
  "Bodywork",
];

const commits = [
  {
    hash: "b465bbd",
    author: "brnfrnds",
    date: "2h ago",
    message: "Updated suspension geometry on Real",
    dept: "Suspension",
    parts: 3,
    added: 47,
    deleted: 12,
  },
  {
    hash: "f8e2a91",
    author: "brnfrnds",
    date: "4h ago",
    message: "A-arm load simulation results",
    dept: "Suspension",
    parts: 8,
    added: 124,
    deleted: 56,
  },
  {
    hash: "a91c3e7",
    author: "maria.s",
    date: "5h ago",
    message: "Add brake caliper revision v3",
    dept: "Brakes",
    parts: 2,
    added: 18,
    deleted: 4,
  },
  {
    hash: "7d2f1bc",
    author: "brnfrnds",
    date: "1d ago",
    message: "Approved cooling system config for Theoretical",
    dept: "Cooling",
    parts: 1,
    added: 5,
    deleted: 1,
  },
  {
    hash: "c4e8f3b",
    author: "joao.t",
    date: "1d ago",
    message: "Inverter firmware v2.4 flash",
    dept: "Electronics",
    parts: 5,
    added: 203,
    deleted: 89,
  },
  {
    hash: "3e8f9aa",
    author: "brnfrnds",
    date: "2d ago",
    message: "New part registered: upright assembly #008",
    dept: "Suspension",
    parts: 4,
    added: 32,
    deleted: 0,
  },
  {
    hash: "f1d2a44",
    author: "maria.s",
    date: "2d ago",
    message: "Pedal box mounting points updated",
    dept: "Brakes",
    parts: 2,
    added: 15,
    deleted: 7,
  },
  {
    hash: "9a2b3cc",
    author: "ana.l",
    date: "3d ago",
    message: "HV precharge circuit verification",
    dept: "Powertrain",
    parts: 6,
    added: 89,
    deleted: 23,
  },
  {
    hash: "5e7f1dd",
    author: "joao.t",
    date: "3d ago",
    message: "Damper calibration data logged",
    dept: "Suspension",
    parts: 3,
    added: 67,
    deleted: 34,
  },
  {
    hash: "2b4c6e8",
    author: "brnfrnds",
    date: "4d ago",
    message: "Sidepod inlet geometry revision",
    dept: "Bodywork",
    parts: 12,
    added: 456,
    deleted: 0,
  },
];

const deptColors: Record<string, string> = {
  Suspension: "bg-secondary text-secondary-content",
  Brakes: "bg-warning text-warning-content",
  Powertrain: "bg-error text-error-content",
  Electronics: "bg-accent text-accent-content",
  Cooling: "bg-info text-info-content",
  Bodywork: "bg-neutral text-neutral-content",
};

function CommitFilters() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <label className="input input-bordered flex items-center gap-2 flex-1 min-w-[200px]">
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
          placeholder="Search parts, configs, authors…"
        />
        <kbd className="kbd kbd-sm">⌘K</kbd>
      </label>

      <select className="select select-bordered w-44" defaultValue="">
        <option value="">All departments</option>
        {departments.map((d) => (
          <option key={d} value={d}>
            {d}
          </option>
        ))}
      </select>

      <select className="select select-bordered w-36" defaultValue="">
        <option value="">Newest first</option>
        <option value="">Oldest first</option>
      </select>

      <div className="join">
        <button className="join-item btn btn-outline btn-sm">Commits</button>
        <button className="join-item btn btn-outline btn-sm btn-active">
          Graph
        </button>
      </div>
    </div>
  );
}

const deptDotColors: Record<string, string> = {
  Suspension: "stroke-secondary",
  Brakes: "stroke-warning",
  Powertrain: "stroke-error",
  Electronics: "stroke-accent",
  Cooling: "stroke-info",
  Bodywork: "stroke-neutral",
};

function CommitDot({ dept }: { dept: string }) {
  return (
    <svg
      width="20"
      height="28"
      viewBox="0 0 20 28"
      className={deptDotColors[dept] || "stroke-base-content/30"}
      fill="none"
      strokeWidth="2"
    >
      <line x1="10" y1="0" x2="10" y2="28" strokeOpacity="0.15" />
      <circle
        cx="10"
        cy="14"
        r="4"
        className="fill-base-100"
        stroke="inherit"
      />
    </svg>
  );
}

function CommitTable() {
  return (
    <div className="card bg-base-100 border border-base-300 rounded-box overflow-hidden">
      <div className="overflow-x-auto">
        <table className="table table-pin-rows">
          <thead>
            <tr className="text-base-content/50 font-mono text-xs">
              <th className="w-6" />
              <th>Hash</th>
              <th>Author</th>
              <th>Message</th>
              <th className="hidden md:table-cell">Department</th>
              <th className="text-right">Parts</th>
              <th className="text-right hidden sm:table-cell">Date</th>
            </tr>
          </thead>
          <tbody>
            {commits.map((c) => (
              <tr
                key={c.hash}
                className="hover:bg-base-200/50 cursor-pointer transition-colors"
              >
                <td>
                  <CommitDot dept={c.dept} />
                </td>
                <td className="font-mono text-xs text-info">{c.hash}</td>
                <td className="font-mono text-xs text-base-content/70">
                  {c.author}
                </td>
                <td className="max-w-[260px] truncate">{c.message}</td>
                <td className="hidden md:table-cell">
                  <div className={`badge badge-sm ${deptColors[c.dept]}`}>
                    {c.dept}
                  </div>
                </td>
                <td className="text-right font-mono text-xs text-base-content/70">
                  {c.parts} parts
                </td>
                <td className="text-right text-base-content/50 text-xs hidden sm:table-cell">
                  {c.date}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between px-6 py-3 border-t border-base-300">
        <span className="text-xs text-base-content/50 font-mono">
          1–10 of 47 commits
        </span>
        <div className="join">
          <button className="join-item btn btn-sm">«</button>
          <button className="join-item btn btn-sm btn-active">1</button>
          <button className="join-item btn btn-sm">2</button>
          <button className="join-item btn btn-sm">3</button>
          <button className="join-item btn btn-sm">4</button>
          <button className="join-item btn btn-sm">5</button>
          <button className="join-item btn btn-sm">»</button>
        </div>
      </div>
    </div>
  );
}

function CommitDetail() {
  return (
    <div className="w-80 shrink-0 hidden xl:block">
      <div className="card bg-base-100 border border-base-300 rounded-box">
        <div className="card-body">
          <h3 className="card-title text-sm">b465bbd</h3>
          <p className="text-sm text-base-content/70 line-clamp-2">
            Updated suspension geometry on Real
          </p>

          <div className="flex flex-wrap gap-1 mt-1">
            <div className="badge badge-sm badge-outline badge-secondary">
              Suspension
            </div>
            <div className="badge badge-sm badge-outline">HEAD</div>
          </div>

          <div className="divider my-2" />

          <div className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-base-content/50">Author</span>
              <span className="font-mono">brnfrnds</span>
            </div>
            <div className="flex justify-between">
              <span className="text-base-content/50">Date</span>
              <span>2 hours ago</span>
            </div>
            <div className="flex justify-between">
              <span className="text-base-content/50">Parent</span>
              <span className="font-mono text-info">f8e2a91</span>
            </div>
            <div className="flex justify-between">
              <span className="text-base-content/50">Parts</span>
              <span>3 affected</span>
            </div>
            <div className="flex justify-between">
              <span className="text-base-content/50">Car Config</span>
              <span className="font-mono">Real</span>
            </div>
          </div>

          <div className="divider my-2" />

          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs">
              <div className="h-2 w-full rounded-full bg-base-300 overflow-hidden">
                <div className="h-full w-3/4 rounded-full bg-success" />
              </div>
              <span className="text-success font-mono shrink-0">+47 specs</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <div className="h-2 w-full rounded-full bg-base-300 overflow-hidden">
                <div className="h-full w-1/4 rounded-full bg-error" />
              </div>
              <span className="text-error font-mono shrink-0">-12 specs</span>
            </div>
          </div>

          <div className="divider my-2" />

          <div>
            <span className="text-xs text-base-content/50 font-mono tracking-wider uppercase">
              Affected Parts
            </span>
            <div className="mt-2 space-y-1">
              {[
                "erta24/suspension/geometry",
                "erta24/suspension/arms",
                "erta24/config/chassis",
              ].map((p) => (
                <div
                  key={p}
                  className="flex items-center gap-2 text-xs font-mono text-base-content/70"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    strokeWidth="2"
                    fill="none"
                    stroke="currentColor"
                    className="size-3 shrink-0"
                  >
                    <circle cx="12" cy="12" r="3" />
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.32 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                  </svg>
                  <span className="truncate">{p}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="divider my-2" />

          <div>
            <span className="text-xs text-base-content/50 font-mono tracking-wider uppercase">
              Board Revision
            </span>
            <div className="mt-1 flex items-center gap-2 text-xs font-mono">
              <span className="text-base-content/70">PCBA-024-C</span>
              <div className="badge badge-xs badge-outline badge-warning">
                pending fab
              </div>
            </div>
          </div>

          <div className="card-actions mt-3">
            <button className="btn btn-outline btn-sm w-full">
              View full diff
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CommitsPage;
