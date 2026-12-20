import type { ReactNode } from "react";

export type AppView =
  | "dashboard"
  | "documents"
  | "generation"
  | "review"
  | "paper"
  | "settings";
const views: {
  id: AppView;
  label: string;
  icon: string;
  title: string;
  description: string;
}[] = [
  {
    id: "dashboard",
    label: "Home",
    icon: "⌂",
    title: "Your workspace",
    description: "From your study notes to a ready-to-print question paper.",
  },
  {
    id: "documents",
    label: "Upload materials",
    icon: "1",
    title: "Upload study materials",
    description:
      "Add your notes, textbooks, or slides. We’ll prepare them for you.",
  },
  {
    id: "generation",
    label: "Create questions",
    icon: "2",
    title: "Create questions",
    description: "Choose a subject and let your materials guide the questions.",
  },
  {
    id: "review",
    label: "Review questions",
    icon: "3",
    title: "Review your questions",
    description:
      "Check the wording and answers, then approve questions for your paper.",
  },
  {
    id: "paper",
    label: "Build a paper",
    icon: "4",
    title: "Build your question paper",
    description:
      "Choose approved questions and download a PDF or Word document.",
  },
  {
    id: "settings",
    label: "Settings",
    icon: "⚙",
    title: "Settings",
    description:
      "Set up your AI model once. Use it whenever you create questions.",
  },
];
interface Props {
  activeView: AppView;
  children: ReactNode;
  documentCount: number;
  health: "checking" | "online" | "offline";
  isRefreshing: boolean;
  onNavigate: (view: AppView) => void;
  pendingCount?: number;
  onRefresh: () => void;
  onLogout?: () => void;
}
<<<<<<< HEAD

const healthLabels = {
  checking: "Checking connection...",
  online: "Connected",
  offline: "Offline",
};

const viewTitles: Record<AppView, { title: string; subtitle: string }> = {
  dashboard: { title: "Dashboard", subtitle: "Your workspace" },
  documents: { title: "Study Materials", subtitle: "Your course files" },
  generation: { title: "Questions", subtitle: "Create and review" },
  paper: { title: "Paper Builder", subtitle: "Make an exam paper" },
};

=======
>>>>>>> 1a813fb4eaff5c2916cba797b388b19cb15c96ad
export function AppShell({
  activeView,
  children,
  health,
  onNavigate,
  pendingCount = 0,
  onRefresh,
  isRefreshing,
  onLogout,
}: Props) {
  const current = views.find((view) => view.id === activeView)!;
  return (
    <div className="app-shell">
      <aside className="sidebar">
<<<<<<< HEAD
        <div className="brand" aria-label="Question Paper Generator">
          <div className="brand-mark" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14 2 14 8 20 8"></polyline>
              <line x1="16" y1="13" x2="8" y2="13"></line>
              <line x1="16" y1="17" x2="8" y2="17"></line>
              <polyline points="10 9 9 9 8 9"></polyline>
            </svg>
          </div>
          <div className="brand-copy">
            <strong>Question Paper Generator</strong>
            <small>For faculty and reviewers</small>
          </div>
        </div>

        <nav className="primary-nav" aria-label="Primary navigation">
          <button
            className={activeView === "dashboard" ? "nav-item is-active" : "nav-item"}
            type="button"
            onClick={() => onNavigate("dashboard")}
          >
            <span className="nav-label">
              <svg className="nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="7" height="7"></rect>
                <rect x="14" y="3" width="7" height="7"></rect>
                <rect x="14" y="14" width="7" height="7"></rect>
                <rect x="3" y="14" width="7" height="7"></rect>
              </svg>
              Dashboard
            </span>
          </button>

          <button
            className={activeView === "documents" ? "nav-item is-active" : "nav-item"}
            type="button"
            onClick={() => onNavigate("documents")}
          >
            <span className="nav-label">
              <svg className="nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path>
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>
              </svg>
              Study Materials
            </span>
            <span className="nav-count">{documentCount}</span>
          </button>

          <button
            className={activeView === "generation" ? "nav-item is-active" : "nav-item"}
            type="button"
            onClick={() => onNavigate("generation")}
          >
            <span className="nav-label">
              <svg className="nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="16" x2="12" y2="12"></line>
                <line x1="12" y1="8" x2="12.01" y2="8"></line>
              </svg>
              Questions
            </span>
          </button>

          <button
            className={activeView === "paper" ? "nav-item is-active" : "nav-item"}
            type="button"
            onClick={() => onNavigate("paper")}
          >
            <span className="nav-label">
              <svg className="nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="6 9 6 2 18 2 18 9"></polyline>
                <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path>
                <rect x="6" y="14" width="12" height="8"></rect>
              </svg>
              Paper Builder
            </span>
          </button>
        </nav>

        <div className="sidebar-footer">
          <div className="connection-card">
            <span className={`connection-status is-${health}`}>
              <span className="status-dot" aria-hidden="true" />
              {healthLabels[health]}
            </span>
            <span className="sidebar-hint">Workspace status</span>
          </div>
=======
        <button
          className="brand"
          type="button"
          onClick={() => onNavigate("dashboard")}
          aria-label="ExamForge home"
        >
          <span className="brand-mark">E</span>
          <span className="brand-copy">
            <strong>ExamForge</strong>
            <small>Made for educators</small>
          </span>
        </button>
        <p className="nav-caption">YOUR WORKSPACE</p>
        <nav className="primary-nav" aria-label="Main navigation">
          {views.map((view) => (
            <button
              key={view.id}
              className={`nav-item ${activeView === view.id ? "is-active" : ""}`}
              type="button"
              aria-current={activeView === view.id ? "page" : undefined}
              onClick={() => onNavigate(view.id)}
            >
              <span className="nav-label">
                <span className="step-icon" aria-hidden="true">
                  {view.icon}
                </span>
                {view.label}
              </span>
              {view.id === "review" && pendingCount > 0 && (
                <span className="nav-count">{pendingCount}</span>
              )}
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="sidebar-help">
            <strong>A little help getting started?</strong>
            <p>Follow steps 1–4. You can return to any step at any time.</p>
          </div>
          <span className={`connection-status is-${health}`}>
            <span className="status-dot" />
            {health === "online"
              ? "Connected"
              : health === "offline"
                ? "Server unavailable"
                : "Connecting…"}
          </span>
          <button
            className="sidebar-logout-btn"
            type="button"
            onClick={onLogout}
          >
            Sign out
          </button>
>>>>>>> 1a813fb4eaff5c2916cba797b388b19cb15c96ad
        </div>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <div className="topbar-title-group">
<<<<<<< HEAD
            <h1 className="topbar-main-title">{viewTitles[activeView].title}</h1>
            <p className="topbar-subtitle">{viewTitles[activeView].subtitle}</p>
          </div>

          <div className="topbar-actions">
            <button
              className="button button-secondary topbar-action-btn"
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              aria-label={isRefreshing ? "Refreshing workspace" : "Refresh workspace"}
              title="Refresh Workspace"
            >
              <svg className={`btn-icon ${isRefreshing ? "is-spinning" : ""}`} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="23 4 23 10 17 10"></polyline>
                <polyline points="1 20 1 14 7 14"></polyline>
                <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
              </svg>
              <span>{isRefreshing ? "Refreshing..." : "Refresh"}</span>
            </button>

            {onLogout && (
              <button
                className="button button-logout topbar-logout-btn"
                type="button"
                onClick={onLogout}
                aria-label="Sign out"
                title="Logout from account"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                  <polyline points="16 17 21 12 16 7"></polyline>
                  <line x1="21" y1="12" x2="9" y2="12"></line>
                </svg>
                <span>Logout</span>
              </button>
            )}
=======
            <h1 className="topbar-main-title">{current.title}</h1>
            <p className="topbar-subtitle">{current.description}</p>
>>>>>>> 1a813fb4eaff5c2916cba797b388b19cb15c96ad
          </div>
          <button
            className="button button-secondary"
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
          >
            {isRefreshing ? "Refreshing…" : "↻ Refresh"}
          </button>
        </header>
        {health === "offline" && (
          <div className="offline-banner" role="alert">
            We can’t reach the server. Check that it’s running, then use
            Refresh.
          </div>
        )}
        <div className="page-viewport-container">{children}</div>
      </main>
    </div>
  );
}
