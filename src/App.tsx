import { startTransition, useEffect, useState } from "react";
import "./App.css";
import { AuthProvider } from "./lib/authContext";
import AuthGate from "./components/AuthGate";
import HomePage from "./pages/home/HomePage";
import CommitsPage from "./pages/commits/CommitsPage";
import TestRunsPage from "./pages/test-runs/TestRunsPage";
import RunDetailPage from "./pages/runs/RunDetailPage";
import TimelinePage from "./pages/timeline/TimelinePage";
import AboutPage from "./pages/about/AboutPage";
import ChassisAeroPage from "./pages/departments/ChassisAeroPage";
import PowTelecPage from "./pages/departments/PowTelecPage";
import SoftwarePage from "./pages/departments/SoftwarePage";
import DynamicsPage from "./pages/departments/DynamicsPage";
import MarketingPage from "./pages/departments/MarketingPage";
import ManagementPage from "./pages/departments/ManagementPage";
import ConfigPage from "./pages/configs/ConfigPage";
import ComparePage from "./pages/configs/ComparePage";
import TvsdPage from "./pages/tvsd/TvsdPage";
import PartsPage from "./pages/parts/PartsPage";
import HistoryPage from "./pages/history/HistoryPage";
import CarPage from "./pages/car/CarPage";
import SponsorsOverviewPage from "./pages/sponsors/SponsorsOverviewPage";
import SponsorsRosterPage from "./pages/sponsors/SponsorsRosterPage";
import OutreachPage from "./pages/marketing/OutreachPage";
import ContentPage from "./pages/marketing/ContentPage";
import EventsPage from "./pages/marketing/EventsPage";
import ApplicationsPage from "./pages/marketing/ApplicationsPage";
import MediaPage from "./pages/marketing/MediaPage";
import AccessRequestsPage from "./pages/access-requests/AccessRequestsPage";
import UsersRosterPage from "./pages/team/UsersRosterPage";
import WhiteboardPage from "./pages/team/WhiteboardPage";
import TodoPage from "./pages/tasks/TodoPage";
import TaskDetailPage from "./pages/tasks/TaskDetailPage";
import ChatPage from "./pages/chat/ChatPage";
import PlaceholderPage from "./pages/shared/PlaceholderPage";
import Sidebar from "./components/Sidebar";

function isValidPage(page: string) {
  return [
    "home",
    "car",
    "commits",
    "test-runs",
    "timeline",
    "about",
    "deps-cha6aero",
    "deps-powtelec",
    "deps-software",
    "deps-dynamics",
    "deps-marketing",
    "deps-management",
    "config-theoretical",
    "config-real",
    "config-compare",
    "tvsd",
    "parts-active",
    "parts-pending",
    "parts-retired",
    "history",
    "sponsors-overview",
    "sponsors-roster",
    "mkt-outreach",
    "mkt-content",
    "mkt-events",
    "mkt-applications",
    "mkt-media",
    "access-requests",
    "users-roster",
    "whiteboard",
    "todo",
    "calendar",
    "deadlines",
    "notes",
    "polls",
    "members",
    "penalty-points",
    "feedback",
    "requests",
    "storage",
  ].includes(page);
}

function pageToCrumbs(page: string): { label: string; navigate?: string }[] {
  if (page.startsWith("run/")) {
    return [
      { label: "Home", navigate: "home" },
      { label: "Test Runs", navigate: "test-runs" },
      { label: "Run" },
    ];
  }
  if (page.startsWith("task/")) {
    return [
      { label: "Home", navigate: "home" },
      { label: "TODO", navigate: "todo" },
      { label: "Task" },
    ];
  }
  switch (page) {
    case "home":
      return [{ label: "Home" }];
    case "car":
      return [{ label: "Home", navigate: "home" }, { label: "Car" }];
    case "commits":
      return [{ label: "Home", navigate: "home" }, { label: "Commits" }];
    case "test-runs":
      return [{ label: "Home", navigate: "home" }, { label: "Test Runs" }];
    case "timeline":
      return [{ label: "Home", navigate: "home" }, { label: "Timeline" }];
    case "about":
      return [{ label: "Home", navigate: "home" }, { label: "About" }];
    case "deps-cha6aero":
      return [
        { label: "Home", navigate: "home" },
        { label: "Departments" },
        { label: "Chassis/Aero" },
      ];
    case "deps-powtelec":
      return [
        { label: "Home", navigate: "home" },
        { label: "Departments" },
        { label: "PowT/Elec" },
      ];
    case "deps-software":
      return [
        { label: "Home", navigate: "home" },
        { label: "Departments" },
        { label: "Software" },
      ];
    case "deps-dynamics":
      return [
        { label: "Home", navigate: "home" },
        { label: "Departments" },
        { label: "Dynamics" },
      ];
    case "deps-marketing":
      return [
        { label: "Home", navigate: "home" },
        { label: "Departments" },
        { label: "Marketing" },
      ];
    case "deps-management":
      return [
        { label: "Home", navigate: "home" },
        { label: "Departments" },
        { label: "Management" },
      ];
    case "config-theoretical":
      return [
        { label: "Home", navigate: "home" },
        { label: "Configs" },
        { label: "Theoretical" },
      ];
    case "config-real":
      return [
        { label: "Home", navigate: "home" },
        { label: "Configs" },
        { label: "Real" },
      ];
    case "config-compare":
      return [
        { label: "Home", navigate: "home" },
        { label: "Configs" },
        { label: "Compare" },
      ];
    case "tvsd":
      return [{ label: "Home", navigate: "home" }, { label: "TVSD" }];
    case "parts-active":
      return [
        { label: "Home", navigate: "home" },
        { label: "Parts" },
        { label: "BOM" },
      ];
    case "parts-pending":
      return [
        { label: "Home", navigate: "home" },
        { label: "Parts" },
        { label: "Storage" },
      ];
    case "parts-retired":
      return [
        { label: "Home", navigate: "home" },
        { label: "Parts" },
        { label: "Decommissioned" },
      ];
    case "history":
      return [{ label: "Home", navigate: "home" }, { label: "History" }];
    case "sponsors-overview":
      return [
        { label: "Home", navigate: "home" },
        { label: "Sponsors" },
        { label: "Overview" },
      ];
    case "sponsors-roster":
      return [
        { label: "Home", navigate: "home" },
        { label: "Sponsors" },
        { label: "Active" },
      ];
    case "mkt-outreach":
      return [
        { label: "Home", navigate: "home" },
        { label: "Marketing Tools" },
        { label: "Outreach" },
      ];
    case "mkt-content":
      return [
        { label: "Home", navigate: "home" },
        { label: "Marketing Tools" },
        { label: "Content" },
      ];
    case "mkt-events":
      return [
        { label: "Home", navigate: "home" },
        { label: "Marketing Tools" },
        { label: "Events" },
      ];
    case "mkt-applications":
      return [
        { label: "Home", navigate: "home" },
        { label: "Marketing Tools" },
        { label: "Applications" },
      ];
    case "mkt-media":
      return [
        { label: "Home", navigate: "home" },
        { label: "Marketing Tools" },
        { label: "Media" },
      ];
    case "access-requests":
      return [
        { label: "Home", navigate: "home" },
        { label: "Access Requests" },
      ];
    case "users-roster":
      return [
        { label: "Home", navigate: "home" },
        { label: "Team" },
        { label: "Users" },
      ];
    case "whiteboard":
      return [
        { label: "Home", navigate: "home" },
        { label: "Team" },
        { label: "Whiteboard" },
      ];
    case "todo":
      return [{ label: "Home", navigate: "home" }, { label: "TODO" }];
    case "calendar":
      return [{ label: "Home", navigate: "home" }, { label: "Calendar" }];
    case "deadlines":
      return [{ label: "Home", navigate: "home" }, { label: "Deadlines" }];
    case "notes":
      return [{ label: "Home", navigate: "home" }, { label: "Notes" }];
    case "polls":
      return [{ label: "Home", navigate: "home" }, { label: "Meeting Polls" }];
    case "members":
      return [
        { label: "Home", navigate: "home" },
        { label: "Team" },
        { label: "Members" },
      ];
    case "penalty-points":
      return [
        { label: "Home", navigate: "home" },
        { label: "Team" },
        { label: "Penalty Points" },
      ];
    case "feedback":
      return [
        { label: "Home", navigate: "home" },
        { label: "Team" },
        { label: "Feedback" },
      ];
    case "requests":
      return [
        { label: "Home", navigate: "home" },
        { label: "Team" },
        { label: "Requests" },
      ];
    case "storage":
      return [
        { label: "Home", navigate: "home" },
        { label: "Team" },
        { label: "Storage" },
      ];
    default:
      if (page.startsWith("chat/")) {
        return [{ label: "Home", navigate: "home" }, { label: "Support Chat" }];
      }
      return [{ label: "Home" }];
  }
}

function Breadcrumbs({
  page,
  onNavigate,
}: {
  page: string;
  onNavigate: (p: string) => void;
}) {
  const crumbs = pageToCrumbs(page);

  return (
    <div className="breadcrumbs text-xs font-mono uppercase tracking-[0.14em] px-8 pt-5 pb-1 text-base-content/50">
      <ul>
        {crumbs.map((crumb, i) => (
          <li key={i}>
            {crumb.navigate ? (
              <button
                className="link link-hover"
                onClick={() => onNavigate(crumb.navigate!)}
              >
                {crumb.label}
              </button>
            ) : (
              <span className="text-base-content/80">{crumb.label}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function pageToHash(page: string): string {
  return `#/${page}`;
}

function hashToPage(hash: string): string {
  const raw = hash.replace(/^#\/?/, "");
  if (isValidPage(raw)) return raw;
  if (raw.startsWith("run/")) return raw;
  if (raw.startsWith("chat/")) return raw;
  if (raw.startsWith("task/")) return raw;
  return "home";
}

function App() {
  const [page, setPage] = useState(() => hashToPage(window.location.hash));

  // Keep the URL in sync on first load (e.g. fresh visit with empty hash).
  useEffect(() => {
    if (window.location.hash !== pageToHash(page)) {
      window.history.replaceState({}, "", pageToHash(page));
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Back/forward: popstate fires when the user navigates history.
  useEffect(() => {
    const onPop = () => setPage(hashToPage(window.location.hash));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  function navigate(next: string) {
    // Non-urgent: some pages (e.g. Timeline) mount a heavy tree on first
    // visit, and marking the switch as a transition lets React yield instead
    // of blocking the click's own input handler for the whole commit.
    startTransition(() => {
      setPage(next);
    });
    // pushState does NOT fire popstate, so no double-update.
    if (window.location.hash !== pageToHash(next)) {
      window.history.pushState({}, "", pageToHash(next));
    }
  }

  return (
    <AuthProvider>
      <AuthGate>
        <div className="drawer lg:drawer-open bg-base-100 text-base-content">
          <input
            id="sidebar-drawer"
            type="checkbox"
            className="drawer-toggle"
          />

          <div className="drawer-content flex flex-col">
            <div className="hazard-stripes h-1 w-full shrink-0" aria-hidden />
            <Breadcrumbs page={page} onNavigate={navigate} />
            <main
              key={page}
              className="flex-1 px-8 pb-8 text-left animate-fade-in"
            >
              {page === "home" && <HomePage onNavigate={navigate} />}
              {page === "car" && <CarPage />}
              {page === "commits" && <CommitsPage />}
              {page === "test-runs" && <TestRunsPage onNavigate={navigate} />}
              {page.startsWith("run/") && (
                <RunDetailPage runId={page.slice(4)} onNavigate={navigate} />
              )}
              {page.startsWith("task/") && (
                <TaskDetailPage taskId={page.slice(5)} onNavigate={navigate} />
              )}
              {page === "timeline" && <TimelinePage onNavigate={navigate} />}
              {page === "about" && <AboutPage onNavigate={navigate} />}
              {page === "deps-cha6aero" && (
                <ChassisAeroPage onNavigate={navigate} />
              )}
              {page === "deps-powtelec" && (
                <PowTelecPage onNavigate={navigate} />
              )}
              {page === "deps-software" && (
                <SoftwarePage onNavigate={navigate} />
              )}
              {page === "deps-dynamics" && (
                <DynamicsPage onNavigate={navigate} />
              )}
              {page === "deps-marketing" && (
                <MarketingPage onNavigate={navigate} />
              )}
              {page === "deps-management" && (
                <ManagementPage onNavigate={navigate} />
              )}
              {page === "config-theoretical" && <ConfigPage page={page} />}
              {page === "config-real" && <ConfigPage page={page} />}
              {page === "config-compare" && <ComparePage />}
              {page === "tvsd" && <TvsdPage />}
              {page.startsWith("parts-") && (
                <PartsPage page={page} onNavigate={navigate} />
              )}
              {page === "history" && <HistoryPage />}
              {page === "sponsors-overview" && (
                <SponsorsOverviewPage onNavigate={navigate} />
              )}
              {page === "sponsors-roster" && <SponsorsRosterPage />}
              {page === "mkt-outreach" && <OutreachPage />}
              {page === "mkt-content" && <ContentPage />}
              {page === "mkt-events" && <EventsPage />}
              {page === "mkt-applications" && <ApplicationsPage />}
              {page === "mkt-media" && <MediaPage />}
              {page === "access-requests" && <AccessRequestsPage />}
              {page === "users-roster" && <UsersRosterPage />}
              {page === "whiteboard" && <WhiteboardPage />}
              {page === "todo" && (
                <TodoPage onOpenTask={(id) => navigate(`task/${id}`)} />
              )}
              {page === "calendar" && (
                <PlaceholderPage
                  title="Calendar"
                  description="Team events, meetings, reminders, and deadlines."
                />
              )}
              {page === "deadlines" && (
                <PlaceholderPage
                  title="Deadlines"
                  description="Upcoming and past deadlines with competition metadata."
                />
              )}
              {page === "notes" && (
                <PlaceholderPage
                  title="Notes"
                  description="Personal, shared, and department Markdown notes."
                />
              )}
              {page === "polls" && (
                <PlaceholderPage
                  title="Meeting Polls"
                  description="Find a slot that works for everyone and write the meeting to the calendar."
                />
              )}
              {page === "members" && (
                <PlaceholderPage
                  title="Members"
                  description="Team roster, roles, and contact details."
                />
              )}
              {page === "penalty-points" && (
                <PlaceholderPage
                  title="Penalty Points"
                  description="Attendance ledger and points summary."
                />
              )}
              {page === "feedback" && (
                <PlaceholderPage
                  title="Feedback"
                  description="Submit and triage feedback linked to board tasks."
                />
              )}
              {page === "requests" && (
                <PlaceholderPage
                  title="Requests"
                  description="Manufacturing and sponsorship requests."
                />
              )}
              {page === "storage" && (
                <PlaceholderPage
                  title="Storage"
                  description="Inventory of external links and attachments."
                />
              )}
              {page.startsWith("chat/") && (
                <ChatPage topic={page.slice(5)} onNavigate={navigate} />
              )}
            </main>
          </div>

          <Sidebar page={page} onNavigate={navigate} />
        </div>
      </AuthGate>
    </AuthProvider>
  );
}

export default App;
