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
        </div>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <div className="topbar-title-group">
            <h1 className="topbar-main-title">{current.title}</h1>
            <p className="topbar-subtitle">{current.description}</p>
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
