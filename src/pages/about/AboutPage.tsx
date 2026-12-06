import { useEffect, useMemo, useRef, useState } from "react";
import { getParts, type Part } from "../../lib/parts";
import { getSystemStatuses, type SystemStatus } from "../../lib/systemStatus";
import { useAuth } from "../../lib/authContext";
import { DEPARTMENT_TO_PAGE } from "../../lib/auth";
import {
  DEPARTMENT_LABELS,
  DEPARTMENT_SYSTEM_CODES,
  departmentDisplay,
} from "../../lib/departments";
import UserSettingsModal from "../../components/UserSettingsModal";

type Props = {
  onNavigate: (page: string) => void;
};

const DEPARTMENTS = [
  "deps-dynamics",
  "deps-cha6aero",
  "deps-powtelec",
  "deps-software",
  "deps-marketing",
  "deps-management",
];

const DEPARTMENT_BLURBS: Record<string, string> = {
  "deps-dynamics": "Suspension, steering, brakes, and wheels/tires.",
  "deps-cha6aero": "The frame and mechanical systems — chassis and aero.",
  "deps-powtelec": "Electronics, low voltage, and data telemetry.",
  "deps-software": "Tooling and telemetry — plus edit access to every lane.",
  "deps-marketing": "Sponsors, outreach, content, and events.",
  "deps-management": "Budget, milestones, and compliance.",
};

const HUBS = [
  { page: "car", label: "Car", detail: "Build state & completion" },
  {
    page: "parts-active",
    label: "Parts BOM",
    detail: "Full bill of materials",
  },
  { page: "commits", label: "Commits", detail: "Engineering history" },
  { page: "test-runs", label: "Test Runs", detail: "Session results" },
  { page: "timeline", label: "Timeline", detail: "Project chronology" },
  {
    page: "config-compare",
    label: "Configs",
    detail: "Theoretical vs Real comparison",
  },
  { page: "tvsd", label: "TVSD", detail: "Submission document & readiness" },
];

const FAQ: { q: string; a: string }[] = [
  {
    q: "What's a Part ID?",
    a: "Every part gets an ID like FS26-SUS-001 — the season, the owning system, and a running number. It's generated for you the moment you add a part; you never type it by hand.",
  },
  {
    q: "What's the difference between BOM, Storage, and Decommissioned?",
    a: "BOM is every active part on the car right now. Storage is the subset of active parts that also hold spare stock on the shelf. Decommissioned is anything whose status has been changed away from Active — swapped out, retired, or superseded.",
  },
  {
    q: "What's a Scratchpad?",
    a: "A shared notepad on every department page. It autosaves as you type and everyone in the department (and Software) sees the same copy — good for handoff notes, open questions, or anything not worth a formal task.",
  },
  {
    q: "How do department Tasks work?",
    a: "Each department page keeps its own task list with a start and end date. Anyone in that department can add, check off, or delete a task; Software and Team Leader accounts can manage every department's list too.",
  },
  {
    q: "What's the TVSD?",
    a: "The Technical Vehicle Specifications Document — the spec sheet submitted to competition. It's tracked here section by section, each with a readiness status, so you can see what's done, estimated, or still TBD without opening a spreadsheet.",
  },
  {
    q: "What's the Sponsors funnel?",
    a: "Outreach tracks a sponsor conversation through stages — lead, contacted, signed — and an outcome once they've replied. Once a sponsorship is confirmed, it also shows up in the Active sponsors page with tier, contribution, and contact details.",
  },
  {
    q: "Why can't I edit another department's page?",
    a: "Each department only edits its own systems and tools — that keeps ownership clear. Software and Team Leader accounts are the one exception, with edit access everywhere, so they can help out or fix something wherever it's needed.",
  },
];

export default function AboutPage({ onNavigate }: Props) {
  const auth = useAuth();
  const [parts, setParts] = useState<Part[]>([]);
  const [statuses, setStatuses] = useState<Map<string, SystemStatus>>(
    new Map(),
  );
  const [loading, setLoading] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const conceptsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getParts(), getSystemStatuses()])
      .then(([p, s]) => {
        if (cancelled) return;
        setParts(p);
        setStatuses(s);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const active = parts.filter((p) => p.status === "Active");

  const deptCompletion = useMemo(() => {
    const map = new Map<string, number | null>();
    for (const deptKey of DEPARTMENTS) {
      const codes = DEPARTMENT_SYSTEM_CODES[deptKey] ?? [];
      const reported = codes.filter((c) => statuses.has(c));
      if (reported.length === 0) {
        map.set(deptKey, null);
      } else {
        const avg =
          reported.reduce((acc, c) => acc + statuses.get(c)!.completion, 0) /
          reported.length;
        map.set(deptKey, Math.round(avg));
      }
    }
    return map;
  }, [statuses]);

  const me = auth.state === "authorized" ? auth.profile : null;
  const myPage = me ? DEPARTMENT_TO_PAGE[me.department] : null;

  function scrollToConcepts() {
    conceptsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="max-w-full space-y-6">
      {/* Identity */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <div className="hazard-stripes h-7 w-2 shrink-0" aria-hidden />
        <div>
          <h1 className="text-3xl font-semibold">ERTA Formula Student</h1>
          <p className="text-sm italic text-base-content/50">
            A student team designing, building, and racing a Formula Student car
            — FS26 this season.
          </p>
        </div>
        {me && (
          <span className="ml-auto text-sm text-base-content/60">
            Signed in as <span className="font-mono">{me.username}</span> ·{" "}
            {departmentDisplay(me.department)}
          </span>
        )}
      </div>

      {/* About */}
      <div className="card bg-base-100 border border-base-300 rounded-box">
        <div className="card-body">
          <span className="eyebrow">About</span>
          <div className="mt-2 grid gap-6 sm:grid-cols-2">
            <div>
              <h2 className="text-sm font-semibold">The team</h2>
              <p className="mt-1.5 text-sm text-base-content/70">
                ERTA designs and builds a new formula-style race car every
                season and takes it to Formula Student competitions, where the
                car is judged on engineering design, cost, a business case, and
                how it performs on track. FS26 is this year's car.
              </p>
            </div>
            <div>
              <h2 className="text-sm font-semibold">This tool</h2>
              <p className="mt-1.5 text-sm text-base-content/70">
                Meganinho is the team's shared source of truth — parts,
                sponsors, tasks, test results, and reports, all in one place
                instead of scattered across spreadsheets and chats. If it
                matters to more than one person, it belongs here.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        {/* Main column: team structure + live data + navigation */}
        <div className="space-y-6 min-w-0">
          <div className="card bg-base-100 border border-base-300 rounded-box">
            <div className="card-body">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <h2 className="card-title text-lg">Team structure</h2>
                <span className="eyebrow">tap to open</span>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {DEPARTMENTS.map((deptKey) => {
                  const label = DEPARTMENT_LABELS[deptKey] ?? deptKey;
                  const codeCount =
                    DEPARTMENT_SYSTEM_CODES[deptKey]?.length ?? 0;
                  const completion = deptCompletion.get(deptKey);
                  return (
                    <button
                      key={deptKey}
                      className="flex flex-col gap-2 rounded-box border border-base-300 bg-base-200/40 p-4 text-left transition-colors hover:bg-base-200"
                      onClick={() => onNavigate(deptKey)}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium">{label}</span>
                        <span
                          className={
                            "badge badge-sm shrink-0 " +
                            (completion == null
                              ? "badge-ghost"
                              : completion >= 80
                                ? "badge-success"
                                : completion >= 30
                                  ? "badge-warning"
                                  : "badge-error")
                          }
                        >
                          {completion == null
                            ? codeCount
                              ? "No report"
                              : "View only"
                            : `${completion}%`}
                        </span>
                      </div>
                      <div className="text-xs text-base-content/60">
                        {DEPARTMENT_BLURBS[deptKey] ??
                          (codeCount > 0
                            ? `${codeCount} systems owned`
                            : "Read-only lane")}
                      </div>
                      {completion != null && (
                        <progress
                          className={
                            "progress " +
                            (completion >= 80
                              ? "progress-success"
                              : completion >= 30
                                ? "progress-warning"
                                : "progress-error")
                          }
                          value={completion}
                          max={100}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="card bg-base-100 border border-base-300 rounded-box">
            <div className="card-body">
              <h2 className="card-title text-lg">Where things live</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {HUBS.map((h) => (
                  <button
                    key={h.page}
                    className="flex items-center justify-between gap-3 rounded-box border border-base-300 px-4 py-3 text-left transition-colors hover:bg-base-200"
                    onClick={() => onNavigate(h.page)}
                  >
                    <div>
                      <div className="text-sm font-medium">{h.label}</div>
                      <div className="text-xs text-base-content/50">
                        {h.detail}
                      </div>
                    </div>
                    <span className="text-base-content/40">→</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="card bg-base-100 border border-base-300 rounded-box">
            <div className="card-body">
              <div className="flex items-center gap-2 mb-2">
                <span className="eyebrow">Build snapshot</span>
                <div className="badge badge-success badge-outline badge-sm">
                  Live
                </div>
              </div>
              <div className="stats shadow">
                <div className="stat">
                  <div className="stat-title">Active parts</div>
                  <div className="stat-value">
                    {loading ? "—" : active.length}
                  </div>
                  <div className="stat-desc">On the car BOM</div>
                </div>
                <div className="stat">
                  <div className="stat-title">Systems</div>
                  <div className="stat-value">
                    {loading
                      ? "—"
                      : new Set(active.map((p) => p.system_code)).size}
                  </div>
                  <div className="stat-desc">Across the car</div>
                </div>
                <div className="stat">
                  <div className="stat-title">Reports</div>
                  <div className="stat-value">
                    {loading ? "—" : statuses.size}
                  </div>
                  <div className="stat-desc">System completion</div>
                </div>
                <div className="stat">
                  <div className="stat-title">Depts</div>
                  <div className="stat-value">{DEPARTMENTS.length}</div>
                  <div className="stat-desc">Team lanes</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Side column: orientation for people new to the panel */}
        <div className="space-y-6">
          <div className="rounded-box border border-base-300 bg-panel text-base-100">
            <div className="p-5 space-y-5">
              <div className="flex items-center gap-2.5">
                <div
                  className="hazard-stripes h-6 w-1.5 shrink-0"
                  aria-hidden
                />
                <span className="eyebrow-light">New here?</span>
              </div>

              <div>
                <h3 className="text-sm font-semibold">How this works</h3>
                <p className="mt-1.5 text-sm text-base-100/70">
                  Your department is your lane. You can edit anything in it —
                  Software and Team Leader accounts can edit any lane, to help
                  wherever it's needed. Marketing and Management don't own car
                  systems; they run their own tools instead.
                </p>
              </div>

              <div>
                <h3 className="text-sm font-semibold">Getting started</h3>
                <ol className="mt-2 space-y-2">
                  <li className="flex items-start gap-2.5">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-primary/25 font-mono text-[11px]">
                      1
                    </span>
                    <button
                      className="text-left text-sm text-base-100/85 underline decoration-base-100/30 underline-offset-2 hover:text-base-100"
                      onClick={() => setSettingsOpen(true)}
                    >
                      Set your display name in Settings
                    </button>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-primary/25 font-mono text-[11px]">
                      2
                    </span>
                    <button
                      className="text-left text-sm text-base-100/85 underline decoration-base-100/30 underline-offset-2 hover:text-base-100 disabled:no-underline disabled:text-base-100/40"
                      onClick={() => myPage && onNavigate(myPage)}
                      disabled={!myPage}
                    >
                      Open your department and check its Tasks
                    </button>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-primary/25 font-mono text-[11px]">
                      3
                    </span>
                    <button
                      className="text-left text-sm text-base-100/85 underline decoration-base-100/30 underline-offset-2 hover:text-base-100"
                      onClick={() => onNavigate("parts-active")}
                    >
                      Skim the Parts BOM to see what's on the car
                    </button>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-primary/25 font-mono text-[11px]">
                      4
                    </span>
                    <button
                      className="text-left text-sm text-base-100/85 underline decoration-base-100/30 underline-offset-2 hover:text-base-100"
                      onClick={() => onNavigate("timeline")}
                    >
                      Check the Timeline for what's due
                    </button>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-primary/25 font-mono text-[11px]">
                      5
                    </span>
                    <button
                      className="text-left text-sm text-base-100/85 underline decoration-base-100/30 underline-offset-2 hover:text-base-100"
                      onClick={scrollToConcepts}
                    >
                      New to the jargon? Skim Concepts &amp; FAQ below
                    </button>
                  </li>
                </ol>
              </div>

              <div>
                <h3 className="text-sm font-semibold">Locked out?</h3>
                <p className="mt-1.5 text-sm text-base-100/70">
                  Sign in with your team Google account. If you're not
                  recognized yet, you'll get a 6-digit code — pass it to your
                  Team Leader and they'll approve you from Access Requests.
                </p>
              </div>

              <div className="border-t border-base-100/15 pt-4">
                <p className="text-sm text-base-100/70">
                  Still stuck? Use{" "}
                  <span className="font-medium text-base-100">Feedback</span> at
                  the bottom of the sidebar to start a support chat.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Concepts & FAQ */}
      <div
        ref={conceptsRef}
        className="card bg-base-100 border border-base-300 rounded-box scroll-mt-6"
      >
        <div className="card-body">
          <span className="eyebrow">Concepts &amp; FAQ</span>
          <p className="mt-1 text-sm text-base-content/60">
            The vocabulary you'll run into around the app, explained once.
          </p>
          <div className="mt-3 space-y-2">
            {FAQ.map((item) => (
              <details
                key={item.q}
                className="collapse collapse-arrow border border-base-300 bg-base-200/30"
              >
                <summary className="collapse-title text-sm font-medium">
                  {item.q}
                </summary>
                <div className="collapse-content text-sm text-base-content/70">
                  <p>{item.a}</p>
                </div>
              </details>
            ))}
          </div>
        </div>
      </div>

      <UserSettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}
