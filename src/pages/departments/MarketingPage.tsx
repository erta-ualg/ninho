import { useEffect, useMemo, useRef, useState } from "react";
import { getApplications, type Application } from "../../lib/applications";
import { getContent, type ContentItem } from "../../lib/content";
import { getEvents, type EventViewer, type TeamEvent } from "../../lib/events";
import { getMediaAssets, type MediaAsset } from "../../lib/mediaAssets";
import { getOutreach, type OutreachItem } from "../../lib/outreach";
import { getSponsors, type Sponsor } from "../../lib/sponsors";
import { getScratchpad, saveScratchpad } from "../../lib/scratchpad";
import { DEPARTMENT_TO_PAGE } from "../../lib/auth";
import { useAuth } from "../../lib/authContext";
import TasksCard from "../../components/TasksCard";

type Props = { onNavigate: (page: string) => void };

const tools = [
  {
    page: "mkt-outreach",
    name: "Outreach",
    description: "Track sponsor and partner conversations.",
  },
  {
    page: "mkt-content",
    name: "Content",
    description: "Plan posts and public communications.",
  },
  {
    page: "mkt-events",
    name: "Events",
    description: "Coordinate demos, workshops, and recruitment.",
  },
  {
    page: "mkt-applications",
    name: "Applications",
    description: "Manage Marketing applicants.",
  },
  {
    page: "mkt-media",
    name: "Media",
    description: "Keep shared asset links organized.",
  },
];

function todayString() {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export default function MarketingPage({ onNavigate }: Props) {
  const auth = useAuth();
  const department =
    auth.state === "authorized" ? auth.profile.department : null;
  const username = auth.state === "authorized" ? auth.profile.username : "";
  const viewer: EventViewer =
    department !== null
      ? { department, username }
      : { department: "", username: "" };
  const canManageTasks =
    department !== null &&
    (department === "software" ||
      department === "teamleader" ||
      DEPARTMENT_TO_PAGE[department] === "deps-marketing");

  const [outreach, setOutreach] = useState<OutreachItem[]>([]);
  const [content, setContent] = useState<ContentItem[]>([]);
  const [events, setEvents] = useState<TeamEvent[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>([]);
  const [sponsors, setSponsors] = useState<Sponsor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [scratchpad, setScratchpad] = useState("");
  const [scratchpadLoaded, setScratchpadLoaded] = useState(false);
  const [scratchpadState, setScratchpadState] = useState<
    "idle" | "waiting" | "saved"
  >("idle");
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      getOutreach(),
      getContent(),
      getEvents(viewer),
      getApplications(),
      getMediaAssets(),
      getSponsors(),
    ])
      .then(
        ([
          nextOutreach,
          nextContent,
          nextEvents,
          nextApplications,
          nextMedia,
          nextSponsors,
        ]) => {
          if (cancelled) return;
          setOutreach(nextOutreach);
          setContent(nextContent);
          setEvents(nextEvents);
          setApplications(nextApplications);
          setMediaAssets(nextMedia);
          setSponsors(nextSponsors);
          setLoading(false);
        },
      )
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : String(err));
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    getScratchpad("deps-marketing")
      .then((text) => {
        if (cancelled) return;
        setScratchpad(text);
        setScratchpadLoaded(true);
      })
      .catch(() => {
        if (!cancelled) setScratchpadLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(
    () => () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    },
    [],
  );

  function handleScratchpadChange(value: string) {
    setScratchpad(value);
    if (!scratchpadLoaded) return;
    setScratchpadState("waiting");
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      try {
        await saveScratchpad("deps-marketing", value);
        setScratchpadState("saved");
      } catch {
        setScratchpadState("idle");
      }
    }, 1200);
  }

  const stats = useMemo(() => {
    const openOutreach = outreach.filter((item) =>
      ["lead", "contacted", "contact_again"].includes(item.stage),
    ).length;
    const scheduledContent = content.filter(
      (item) => item.status === "scheduled",
    ).length;
    const upcomingEvents = events.filter(
      (item) =>
        ["planned", "confirmed"].includes(item.status) &&
        item.date >= todayString(),
    ).length;
    const receivedApplications = applications.filter(
      (item) => item.status === "received",
    ).length;
    const activeSponsors = sponsors.filter(
      (item) => item.status === "active",
    ).length;
    const sentOutreach = outreach.filter(
      (item) => item.stage !== "lead",
    ).length;
    const signedOutreach = outreach.filter(
      (item) => item.outcome === "signed",
    ).length;
    return [
      {
        label: "Outreach",
        value: outreach.length,
        description: `${openOutreach} open`,
      },
      {
        label: "Content",
        value: content.length,
        description: `${scheduledContent} scheduled`,
      },
      {
        label: "Events",
        value: upcomingEvents,
        description: `${events.length} total`,
      },
      {
        label: "Applications",
        value: applications.length,
        description: `${receivedApplications} received`,
      },
      { label: "Media", value: mediaAssets.length, description: "asset links" },
      {
        label: "Sponsors",
        value: sponsors.length,
        description: `${activeSponsors} active`,
      },
      {
        label: "Outreach success",
        value: `${sentOutreach > 0 ? Math.round((signedOutreach / sentOutreach) * 100) : 0}%`,
        description: `${signedOutreach} signed of ${sentOutreach} sent`,
      },
    ];
  }, [applications, content, events, mediaAssets, outreach, sponsors]);

  return (
    <div className="max-w-full space-y-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h1 className="text-3xl font-semibold">Marketing</h1>
        <div className="badge badge-outline badge-info">Department</div>
        <span className="text-sm italic text-base-content/50">
          Outreach, sponsorships, socials, and team visibility work live here.
        </span>
      </div>

      {error && (
        <div className="alert alert-error">
          <span>Failed to load Marketing data: {error}</span>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-6">
          <div className="card rounded-box border border-base-300 bg-base-100">
            <div className="card-body">
              <div className="mb-2 flex items-center gap-2">
                <span className="eyebrow">Overview</span>
                <div className="badge badge-success badge-outline badge-sm">
                  Live
                </div>
              </div>
              <div className="stats stats-vertical shadow sm:stats-horizontal">
                {stats.map((stat) => (
                  <div className="stat" key={stat.label}>
                    <div className="stat-title">{stat.label}</div>
                    <div className="stat-value">
                      {loading ? "—" : stat.value}
                    </div>
                    <div className="stat-desc">{stat.description}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="card rounded-box border border-base-300 bg-base-100">
            <div className="card-body">
              <h2 className="card-title text-lg">Marketing tools</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {tools.map((tool) => (
                  <button
                    className="flex flex-col gap-1 rounded-box border border-base-300 px-4 py-3 text-left transition-colors hover:bg-base-200"
                    key={tool.page}
                    onClick={() => onNavigate(tool.page)}
                  >
                    <span className="text-sm font-medium">{tool.name}</span>
                    <span className="text-xs text-base-content/50">
                      {tool.description}
                    </span>
                  </button>
                ))}
              </div>
              <p className="mt-4 text-xs text-base-content/50">
                Use the tools above to keep campaigns, content, events,
                applicants, and media links up to date.
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card rounded-box border border-base-300 bg-base-100">
            <div className="card-body p-4">
              <div className="mb-2 flex items-center justify-between gap-3">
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
                onChange={(event) => handleScratchpadChange(event.target.value)}
              />
              <div className="label">Shared with the team</div>
            </div>
          </div>
          <TasksCard
            department="deps-marketing"
            canManage={canManageTasks}
            username={username}
            onOpenTask={(id) => onNavigate(`task/${id}`)}
          />
        </div>
      </div>
    </div>
  );
}
