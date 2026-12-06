import { useEffect, useRef, useState } from "react";
import { useAuth } from "../lib/authContext";
import { isAdmin, signOut, type Department } from "../lib/auth";
import { safePhotoUrl } from "../lib/accessRequests";
import { departmentDisplay } from "../lib/departments";
import UserSettingsModal from "./UserSettingsModal";
import FeedbackModal from "./FeedbackModal";

function departmentLabel(department: Department): string {
  return departmentDisplay(department);
}

function Sidebar({
  page,
  onNavigate,
}: {
  page: string;
  onNavigate: (p: string) => void;
}) {
  const auth = useAuth();
  const profile = auth.state === "authorized" ? auth.profile : null;
  const photoURL = auth.state === "authorized" ? auth.user.photoURL : null;
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const displayName = profile?.username ?? "";
  const menuRef = useRef<HTMLUListElement>(null);
  const [canScrollMore, setCanScrollMore] = useState(false);

  useEffect(() => {
    const el = menuRef.current;
    if (!el) return;

    const updateScrollState = () => {
      setCanScrollMore(el.scrollHeight - el.scrollTop - el.clientHeight > 4);
    };

    updateScrollState();
    el.addEventListener("scroll", updateScrollState);
    const resizeObserver = new ResizeObserver(updateScrollState);
    resizeObserver.observe(el);

    return () => {
      el.removeEventListener("scroll", updateScrollState);
      resizeObserver.disconnect();
    };
  }, []);

  return (
    <div className="drawer-side">
      <label
        htmlFor="sidebar-drawer"
        aria-label="close sidebar"
        className="drawer-overlay"
      />
      <div className="flex h-full flex-col overflow-hidden bg-panel text-base-100 w-52 border-r border-base-300">
        <div className="flex items-center gap-2.5 px-4 pt-6 pb-4">
          <div className="hazard-stripes h-7 w-2 shrink-0" aria-hidden />
          <div>
            <span className="font-display text-xl font-semibold uppercase leading-none tracking-wide">
              Meganinho
            </span>
            <div className="eyebrow-light mt-1">ERTA · FS26</div>
          </div>
        </div>
        <div className="mx-3 h-px bg-base-300" />
        <div className="relative min-h-0 flex-1">
          <ul
            ref={menuRef}
            className="menu sidebar-scroll h-full w-full flex-nowrap overflow-y-auto overflow-x-hidden px-2 pt-2 pb-2"
          >
            <li className="eyebrow-light px-2 pb-1 pt-4">HOME &amp; TEAM</li>

            <li
              className={
                "rounded-box " + (page === "home" ? "menu-active" : "")
              }
            >
              <button
                className="transition-all duration-200"
                onClick={() => onNavigate("home")}
              >
                <HomeIcon /> Home
              </button>
            </li>

            <li
              className={
                "rounded-box " + (page === "todo" ? "menu-active" : "")
              }
            >
              <button
                className="transition-all duration-200"
                onClick={() => onNavigate("todo")}
              >
                <TodoIcon /> TODO
              </button>
            </li>

            <li
              className={
                "rounded-box " + (page === "timeline" ? "menu-active" : "")
              }
            >
              <button
                className="transition-all duration-200"
                onClick={() => onNavigate("timeline")}
              >
                <TimelineIcon /> Timeline
              </button>
            </li>

            <li
              className={
                "rounded-box " + (page === "users-roster" ? "menu-active" : "")
              }
            >
              <button
                className="transition-all duration-200"
                onClick={() => onNavigate("users-roster")}
              >
                <UsersIcon /> Users
              </button>
            </li>

            <li
              className={
                "rounded-box " + (page === "whiteboard" ? "menu-active" : "")
              }
            >
              <button
                className="transition-all duration-200"
                onClick={() => onNavigate("whiteboard")}
              >
                <PencilIcon /> Whiteboard
              </button>
            </li>

            <li className="eyebrow-light px-2 pb-1 pt-4">DEPARTMENTS</li>

            <li
              className={
                "rounded-box " + (page === "deps-cha6aero" ? "menu-active" : "")
              }
            >
              <button
                className="transition-all duration-200"
                onClick={() => onNavigate("deps-cha6aero")}
              >
                <AeroIcon /> Chassis/Aero
              </button>
            </li>

            <li
              className={
                "rounded-box " + (page === "deps-powtelec" ? "menu-active" : "")
              }
            >
              <button
                className="transition-all duration-200"
                onClick={() => onNavigate("deps-powtelec")}
              >
                <BoltIcon /> PowT/Elec
              </button>
            </li>

            <li
              className={
                "rounded-box " + (page === "deps-software" ? "menu-active" : "")
              }
            >
              <button
                className="transition-all duration-200"
                onClick={() => onNavigate("deps-software")}
              >
                <CodeIcon /> Software
              </button>
            </li>

            <li
              className={
                "rounded-box " + (page === "deps-dynamics" ? "menu-active" : "")
              }
            >
              <button
                className="transition-all duration-200"
                onClick={() => onNavigate("deps-dynamics")}
              >
                <WheelIcon /> Dynamics
              </button>
            </li>

            <li
              className={
                "rounded-box " +
                (page === "deps-marketing" ? "menu-active" : "")
              }
            >
              <button
                className="transition-all duration-200"
                onClick={() => onNavigate("deps-marketing")}
              >
                <MegaphoneIcon /> Marketing
              </button>
            </li>

            <li
              className={
                "rounded-box " +
                (page === "deps-management" ? "menu-active" : "")
              }
            >
              <button
                className="transition-all duration-200"
                onClick={() => onNavigate("deps-management")}
              >
                <BriefcaseIcon /> Management
              </button>
            </li>

            <li className="eyebrow-light px-2 pb-1 pt-4">ENGINEERING</li>

            <li
              className={"rounded-box " + (page === "car" ? "menu-active" : "")}
            >
              <button
                className="transition-all duration-200"
                onClick={() => onNavigate("car")}
              >
                <CarIcon /> Car
              </button>
            </li>

            <li
              className={
                "rounded-box " + (page === "commits" ? "menu-active" : "")
              }
            >
              <button
                className="transition-all duration-200"
                onClick={() => onNavigate("commits")}
              >
                <CommitIcon /> Commits
              </button>
            </li>

            <li className="rounded-box">
              <details open={page.startsWith("config-")}>
                <summary className="transition-all duration-200">
                  <CarIcon /> Configs
                </summary>
                <ul>
                  <li
                    className={
                      "rounded-box " +
                      (page === "config-theoretical" ? "menu-active" : "")
                    }
                  >
                    <button
                      className="transition-all duration-200"
                      onClick={() => onNavigate("config-theoretical")}
                    >
                      Theoretical
                    </button>
                  </li>
                  <li
                    className={
                      "rounded-box " +
                      (page === "config-real" ? "menu-active" : "")
                    }
                  >
                    <button
                      className="transition-all duration-200"
                      onClick={() => onNavigate("config-real")}
                    >
                      Real
                    </button>
                  </li>
                  <li
                    className={
                      "rounded-box " +
                      (page === "config-compare" ? "menu-active" : "")
                    }
                  >
                    <button
                      className="transition-all duration-200"
                      onClick={() => onNavigate("config-compare")}
                    >
                      Compare
                    </button>
                  </li>
                </ul>
              </details>
            </li>

            <li className="rounded-box">
              <details open={page.startsWith("parts-")}>
                <summary className="transition-all duration-200">
                  <BoxIcon /> Parts
                </summary>
                <ul>
                  <li
                    className={
                      "rounded-box " +
                      (page === "parts-active" ? "menu-active" : "")
                    }
                  >
                    <button
                      className="transition-all duration-200"
                      onClick={() => onNavigate("parts-active")}
                    >
                      BOM
                    </button>
                  </li>
                  <li
                    className={
                      "rounded-box " +
                      (page === "parts-pending" ? "menu-active" : "")
                    }
                  >
                    <button
                      className="transition-all duration-200"
                      onClick={() => onNavigate("parts-pending")}
                    >
                      Storage
                    </button>
                  </li>
                  <li
                    className={
                      "rounded-box " +
                      (page === "parts-retired" ? "menu-active" : "")
                    }
                  >
                    <button
                      className="transition-all duration-200"
                      onClick={() => onNavigate("parts-retired")}
                    >
                      Decommissioned
                    </button>
                  </li>
                </ul>
              </details>
            </li>

            <li
              className={
                "rounded-box " + (page === "tvsd" ? "menu-active" : "")
              }
            >
              <button
                className="transition-all duration-200"
                onClick={() => onNavigate("tvsd")}
              >
                <DocumentIcon /> TVSD
              </button>
            </li>

            <li
              className={
                "rounded-box " +
                (page === "test-runs" || page.startsWith("run/")
                  ? "menu-active"
                  : "")
              }
            >
              <button
                className="transition-all duration-200"
                onClick={() => onNavigate("test-runs")}
              >
                <TestRunIcon /> Test Runs
              </button>
            </li>

            <li
              className={
                "rounded-box " + (page === "history" ? "menu-active" : "")
              }
            >
              <button
                className="transition-all duration-200"
                onClick={() => onNavigate("history")}
              >
                <ClockIcon /> History
              </button>
            </li>

            <li className="eyebrow-light px-2 pb-1 pt-4">PUBLIC RELATIONS</li>

            <li className="rounded-box">
              <details open={page.startsWith("sponsors-")}>
                <summary className="transition-all duration-200">
                  <HandshakeIcon /> Sponsors
                </summary>
                <ul>
                  <li
                    className={
                      "rounded-box " +
                      (page === "sponsors-overview" ? "menu-active" : "")
                    }
                  >
                    <button
                      className="transition-all duration-200"
                      onClick={() => onNavigate("sponsors-overview")}
                    >
                      Overview
                    </button>
                  </li>
                  <li
                    className={
                      "rounded-box " +
                      (page === "sponsors-roster" ? "menu-active" : "")
                    }
                  >
                    <button
                      className="transition-all duration-200"
                      onClick={() => onNavigate("sponsors-roster")}
                    >
                      Active
                    </button>
                  </li>
                </ul>
              </details>
            </li>

            <li className="rounded-box">
              <details open={page.startsWith("mkt-")}>
                <summary className="transition-all duration-200">
                  <HandshakeIcon /> Marketing Tools
                </summary>
                <ul>
                  <li
                    className={
                      "rounded-box " +
                      (page === "mkt-outreach" ? "menu-active" : "")
                    }
                  >
                    <button
                      className="transition-all duration-200"
                      onClick={() => onNavigate("mkt-outreach")}
                    >
                      Outreach
                    </button>
                  </li>
                  <li
                    className={
                      "rounded-box " +
                      (page === "mkt-content" ? "menu-active" : "")
                    }
                  >
                    <button
                      className="transition-all duration-200"
                      onClick={() => onNavigate("mkt-content")}
                    >
                      Content
                    </button>
                  </li>
                  <li
                    className={
                      "rounded-box " +
                      (page === "mkt-events" ? "menu-active" : "")
                    }
                  >
                    <button
                      className="transition-all duration-200"
                      onClick={() => onNavigate("mkt-events")}
                    >
                      Events
                    </button>
                  </li>
                  <li
                    className={
                      "rounded-box " +
                      (page === "mkt-applications" ? "menu-active" : "")
                    }
                  >
                    <button
                      className="transition-all duration-200"
                      onClick={() => onNavigate("mkt-applications")}
                    >
                      Applications
                    </button>
                  </li>
                  <li
                    className={
                      "rounded-box " +
                      (page === "mkt-media" ? "menu-active" : "")
                    }
                  >
                    <button
                      className="transition-all duration-200"
                      onClick={() => onNavigate("mkt-media")}
                    >
                      Media
                    </button>
                  </li>
                </ul>
              </details>
            </li>

            <li className="eyebrow-light px-2 pb-1 pt-4">ADMIN</li>

            <li
              className={
                "rounded-box " + (page === "about" ? "menu-active" : "")
              }
            >
              <button
                className="transition-all duration-200"
                onClick={() => onNavigate("about")}
              >
                <InfoIcon /> About
              </button>
            </li>

            {profile && isAdmin(profile.department) && (
              <li
                className={
                  "rounded-box " +
                  (page === "access-requests" ? "menu-active" : "")
                }
              >
                <button
                  className="transition-all duration-200"
                  onClick={() => onNavigate("access-requests")}
                >
                  Access Requests
                </button>
              </li>
            )}

            <li className="rounded-box">
              <button
                className="transition-all duration-200 text-error"
                onClick={() => setFeedbackOpen(true)}
                title="Send feedback or start a support chat"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="size-4"
                >
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
                Feedback
              </button>
            </li>
          </ul>
          <div
            aria-hidden
            className={
              "pointer-events-none absolute inset-x-0 bottom-0 h-50 bg-gradient-to-t from-panel to-transparent transition-opacity duration-200 " +
              (canScrollMore ? "opacity-100" : "opacity-0")
            }
          />
        </div>

        {profile && (
          <div className="border-t border-base-300 px-3 py-3">
            <div className="flex items-center gap-2.5">
              <button
                className="flex min-w-0 flex-1 items-center gap-2.5 rounded-box px-1 py-0.5 text-left transition-colors hover:bg-base-300/40"
                onClick={() => setSettingsOpen(true)}
                title="Open settings"
              >
                {(() => {
                  const photo = safePhotoUrl(photoURL ?? "");
                  return photo ? (
                    <img
                      src={photo}
                      alt=""
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="size-8 shrink-0 rounded-full object-cover"
                    />
                  ) : (
                    <div className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/20 font-display text-base-100">
                      {displayName.slice(0, 1).toUpperCase()}
                    </div>
                  );
                })()}
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-base-100">
                    {displayName}
                  </div>
                  <div className="truncate text-[11px] text-base-100/50">
                    {departmentLabel(profile.department)}
                  </div>
                </div>
              </button>
              <button
                className="btn btn-ghost btn-xs text-base-100/70"
                onClick={() => signOut().catch(() => {})}
                title="Sign out"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
              </button>
            </div>
          </div>
        )}

        <UserSettingsModal
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
        />
        <FeedbackModal
          open={feedbackOpen}
          onClose={() => setFeedbackOpen(false)}
        />
      </div>
    </div>
  );
}

function CommitIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeWidth="2"
      fill="none"
      stroke="currentColor"
      className="size-4"
    >
      <circle cx="12" cy="12" r="4" />
      <line x1="1.05" y1="12" x2="7" y2="12" />
      <line x1="17" y1="12" x2="22.95" y2="12" />
    </svg>
  );
}

function TestRunIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeWidth="2"
      fill="none"
      stroke="currentColor"
      className="size-4"
    >
      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
    </svg>
  );
}

function TimelineIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeWidth="2"
      fill="none"
      stroke="currentColor"
      className="size-4"
    >
      <line x1="3" y1="12" x2="21" y2="12" />
      <circle cx="7" cy="12" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="17" cy="12" r="1.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

function DocumentIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeWidth="2"
      fill="none"
      stroke="currentColor"
      className="size-4"
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
    </svg>
  );
}

function HomeIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeWidth="2"
      fill="none"
      stroke="currentColor"
      className="size-4"
    >
      <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
      <path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    </svg>
  );
}

function CarIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeWidth="2"
      fill="none"
      stroke="currentColor"
      className="size-4"
    >
      <path d="M5 17h14a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2z" />
      <circle cx="7" cy="14" r="2" />
      <circle cx="17" cy="14" r="2" />
      <path d="M5 7l2-4h10l2 4" />
    </svg>
  );
}

function BoxIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeWidth="2"
      fill="none"
      stroke="currentColor"
      className="size-4"
    >
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 2 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
      <line x1="12" y1="22.08" x2="12" y2="12" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeWidth="2"
      fill="none"
      stroke="currentColor"
      className="size-4"
    >
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

function InfoIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeWidth="2"
      fill="none"
      stroke="currentColor"
      className="size-4"
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="16" x2="12" y2="12" />
      <line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
  );
}

function HandshakeIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeWidth="2"
      fill="none"
      stroke="currentColor"
      className="size-4"
    >
      <path d="m11 17 2 2a1 1 0 1 0 3-3" />
      <path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4" />
      <path d="m21 3 1 11h-2" />
      <path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3" />
      <path d="M3 4h8" />
    </svg>
  );
}

function UsersIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeWidth="2"
      fill="none"
      stroke="currentColor"
      className="size-4"
    >
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function TodoIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeWidth="2"
      fill="none"
      stroke="currentColor"
      className="size-4"
    >
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M3 9h18" />
      <path d="M9 4v5" />
    </svg>
  );
}

function AeroIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeWidth="2"
      fill="none"
      stroke="currentColor"
      className="size-4"
    >
      <path d="M3 8h11.5a2.5 2.5 0 1 0-2.34-3.34" />
      <path d="M3 12h15.5a2.5 2.5 0 1 1-2.34 3.34" />
      <path d="M3 16h8.5a2 2 0 1 1-1.87 2.7" />
    </svg>
  );
}

function BoltIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeWidth="2"
      fill="none"
      stroke="currentColor"
      className="size-4"
    >
      <path d="M13 2 3 14h7l-1 8 10-12h-7z" />
    </svg>
  );
}

function CodeIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeWidth="2"
      fill="none"
      stroke="currentColor"
      className="size-4"
    >
      <polyline points="16 18 22 12 16 6" />
      <polyline points="8 6 2 12 8 18" />
    </svg>
  );
}

function WheelIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeWidth="2"
      fill="none"
      stroke="currentColor"
      className="size-4"
    >
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="2" />
      <path d="M12 4v2M12 18v2M4 12h2M18 12h2M6.34 6.34l1.42 1.42M16.24 16.24l1.42 1.42M6.34 17.66l1.42-1.42M16.24 7.76l1.42-1.42" />
    </svg>
  );
}

function MegaphoneIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeWidth="2"
      fill="none"
      stroke="currentColor"
      className="size-4"
    >
      <path d="m3 11 18-5v12L3 13v-2z" />
      <path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" />
    </svg>
  );
}

function BriefcaseIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeWidth="2"
      fill="none"
      stroke="currentColor"
      className="size-4"
    >
      <rect x="2" y="7" width="20" height="14" rx="2" />
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
      <path d="M2 13h20" />
    </svg>
  );
}

function PencilIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeWidth="2"
      fill="none"
      stroke="currentColor"
      className="size-4"
    >
      <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
      <path d="m15 5 4 4" />
    </svg>
  );
}

export default Sidebar;
