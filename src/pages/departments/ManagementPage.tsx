import { useEffect, useRef, useState } from "react";
import { getScratchpad, saveScratchpad } from "../../lib/scratchpad";
import { getSponsors, type Sponsor } from "../../lib/sponsors";
import { getParts, type Part } from "../../lib/parts";
import { canEditManagement, canManageTasksOnPage } from "../../lib/auth";
import { useAuth } from "../../lib/authContext";
import FinanceCard from "../../components/FinanceCard";
import MilestonesCard from "../../components/MilestonesCard";
import ComplianceCard from "../../components/ComplianceCard";
import TasksCard from "../../components/TasksCard";

const PAGE_KEY = "deps-management";

export default function ManagementPage({
  onNavigate,
}: {
  onNavigate?: (page: string) => void;
}) {
  const auth = useAuth();
  const canEdit =
    auth.state === "authorized" && canEditManagement(auth.profile.department);
  const canManageTasks =
    auth.state === "authorized" &&
    canManageTasksOnPage(auth.profile.department, PAGE_KEY);
  const username = auth.state === "authorized" ? auth.profile.username : "";

  const [scratchpad, setScratchpad] = useState("");
  const [scratchpadLoaded, setScratchpadLoaded] = useState(false);
  const [scratchpadState, setScratchpadState] = useState<
    "idle" | "waiting" | "saved"
  >("idle");
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const SAVE_DELAY_MS = 1200;

  const [sponsors, setSponsors] = useState<Sponsor[]>([]);
  const [parts, setParts] = useState<Part[]>([]);
  const [loadingFinanceContext, setLoadingFinanceContext] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getScratchpad(PAGE_KEY)
      .then((text) => {
        if (cancelled) return;
        setScratchpad(text);
        setScratchpadLoaded(true);
      })
      .catch(() => {
        if (cancelled) return;
        setScratchpadLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getSponsors(), getParts()])
      .then(([sponsorList, partList]) => {
        if (cancelled) return;
        setSponsors(sponsorList);
        setParts(partList);
        setLoadingFinanceContext(false);
      })
      .catch(() => {
        if (!cancelled) setLoadingFinanceContext(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function handleScratchpadChange(value: string) {
    setScratchpad(value);
    if (!scratchpadLoaded) return;
    setScratchpadState("waiting");
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      try {
        await saveScratchpad(PAGE_KEY, value);
        setScratchpadState("saved");
      } catch {
        setScratchpadState("idle");
      }
    }, SAVE_DELAY_MS);
  }

  useEffect(() => {
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, []);

  return (
    <div className="max-w-full space-y-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h1 className="text-3xl font-semibold">Management</h1>
        <div className="badge badge-outline badge-info">Department</div>
        <span className="text-sm italic text-base-content/50">
          Budget, milestones, compliance, and team operations sit in this lane.
        </span>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        {/* Main column */}
        <div className="space-y-6 min-w-0">
          <FinanceCard
            sponsors={sponsors}
            parts={parts}
            loadingContext={loadingFinanceContext}
            canEdit={canEdit}
            username={username}
          />
          <MilestonesCard canManage={canEdit} username={username} />
          <ComplianceCard canManage={canEdit} username={username} />
        </div>

        {/* Side column */}
        <div className="space-y-6">
          <div className="card bg-base-100 border border-base-300 rounded-box">
            <div className="card-body p-4">
              <div className="flex items-center justify-between gap-3 mb-2">
                <span className="eyebrow">Scratchpad</span>
                <span className="text-[11px] font-mono text-base-content/40">
                  {scratchpadState === "waiting"
                    ? "Waiting…"
                    : scratchpadState === "saved"
                      ? "Saved"
                      : "Auto-saves"}
                </span>
              </div>
              <textarea
                className="textarea h-28 w-full resize-none"
                placeholder="Capture notes, decisions, and follow-ups..."
                value={scratchpad}
                onChange={(e) => handleScratchpadChange(e.target.value)}
              />
              <div className="label">Shared with the team</div>
            </div>
          </div>

          <TasksCard
            department={PAGE_KEY}
            canManage={canManageTasks}
            username={username}
            onOpenTask={
              onNavigate ? (id) => onNavigate(`task/${id}`) : undefined
            }
          />
        </div>
      </div>
    </div>
  );
}
