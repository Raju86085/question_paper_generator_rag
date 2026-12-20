import type { AppView } from "../components/layout/AppShell";
import type { DocumentRecord } from "../types/documents";
interface Props {
  documents: DocumentRecord[];
  documentError: string | null;
  isLoading: boolean;
  pendingCount: number;
  approvedCount: number;
  onNavigate: (view: AppView) => void;
}
export function DashboardPage({
  documents,
  documentError,
  isLoading,
  pendingCount,
  approvedCount,
  onNavigate,
}: Props) {
  const ready = documents.filter(
    (document) => document.status === "ready",
  ).length;
  const processing = documents.filter((document) =>
    ["uploaded", "processing"].includes(document.status),
  ).length;
  const next =
    ready === 0
      ? "documents"
      : pendingCount > 0
        ? "review"
        : approvedCount > 0
          ? "paper"
          : "generation";
  const steps: {
    view: AppView;
    title: string;
    text: string;
    action: string;
    complete: boolean;
  }[] = [
    {
      view: "documents",
      title: "Add your materials",
      text: "Upload notes, slides, or a textbook for the subject you teach.",
      action: "Upload materials",
      complete: ready > 0,
    },
    {
      view: "generation",
      title: "Create questions",
      text: "Choose the subject, question style, and difficulty. We’ll draft the questions.",
      action: "Create questions",
      complete: pendingCount + approvedCount > 0,
    },
    {
      view: "review",
      title: "Check and approve",
      text: "Read each question and answer. Edit anything you need before approving.",
      action: "Review questions",
      complete: approvedCount > 0,
    },
    {
      view: "paper",
      title: "Build and download",
      text: "Set your total marks and download a paper, with an optional answer key.",
      action: "Build a paper",
      complete: false,
    },
  ];
  return (
<<<<<<< HEAD
    <div className="page-content dashboard-page-content">
      {/* Banner / Hero */}
      <section className="dashboard-hero-card">
        <div className="dashboard-hero-content">
          <span className="hero-pill-badge">Your workspace</span>
          <h2>Create a question paper</h2>
          <p>Upload files, create questions, and download a paper.</p>
          <div className="dashboard-hero-actions">
            <button className="button button-primary" type="button" onClick={onOpenDocuments}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
              Upload Study Material
            </button>
          </div>
        </div>
      </section>

      {/* Stats Cards */}
      <DashboardStats total={documents.length} ready={ready} processing={processing} failed={failed} />

      {/* 2-Column Overview Grid */}
      <section className="dashboard-grid">
        <section className="content-panel recent-panel" aria-labelledby="recent-title">
          <div className="panel-heading panel-heading-inline">
            <div>
              <p className="eyebrow">Recently added</p>
              <h2 id="recent-title">Study Materials</h2>
=======
    <div className="page-content home-page">
      <section className="welcome-card">
        <div>
          <p className="eyebrow">LESS PREPARATION. MORE TEACHING.</p>
          <h2>
            Your next question paper
            <br />
            starts here.
          </h2>
          <p>
            Turn the materials you already teach into questions you can trust.
            You stay in control, from the first draft to the final paper.
          </p>
          <button
            className="button button-primary"
            onClick={() => onNavigate(next)}
          >
            {" "}
            {ready === 0
              ? "Upload your first material"
              : "Continue preparing your paper"}{" "}
            <span aria-hidden="true">→</span>
          </button>
        </div>
        <div className="paper-illustration" aria-hidden="true">
          <div className="paper-mini">
            <span className="mini-label">EXAMFORGE</span>
            <h3>Question paper</h3>
            <div className="mini-line" />
            <div className="mini-line short" />
            <div className="mini-question">1. Explain the key concept…</div>
            <div className="mini-line" />
            <div className="mini-line short" />
            <div className="mini-question">2. Choose the correct answer.</div>
            <div className="mini-options">
              ○ A &nbsp; ○ B &nbsp; ○ C &nbsp; ○ D
            </div>
            <div className="mini-stamp">✓ Reviewed by you</div>
          </div>
        </div>
      </section>
      {documentError && (
        <p className="form-message is-error" role="alert">
          {documentError}
        </p>
      )}
      <div className="home-stats" aria-label="Workspace summary">
        <div>
          <strong>{isLoading ? "…" : ready}</strong>
          <span>Materials ready</span>
        </div>
        <div>
          <strong>{pendingCount}</strong>
          <span>Questions to review</span>
        </div>
        <div>
          <strong>{approvedCount}</strong>
          <span>Approved questions</span>
        </div>
        <div>
          <strong>{processing}</strong>
          <span>Materials processing</span>
        </div>
      </div>
      <div className="section-intro">
        <h2>Four simple steps</h2>
        <p>Everything you need, in the order you need it.</p>
      </div>
      <div className="journey-grid">
        {steps.map((step, index) => (
          <article className="journey-card" key={step.view}>
            <div
              className={`journey-number ${step.complete ? "is-complete" : ""}`}
            >
              {step.complete ? "✓" : `0${index + 1}`}
>>>>>>> 1a813fb4eaff5c2916cba797b388b19cb15c96ad
            </div>
            <h3>{step.title}</h3>
            <p>{step.text}</p>
            <button
              className="text-button"
              onClick={() => onNavigate(step.view)}
            >
              {step.action} →
            </button>
<<<<<<< HEAD
          </div>
          <div className="panel-scroll-body">
            {isLoading ? (
              <p className="inline-state">Loading materials...</p>
            ) : documentError ? (
              <p className="inline-state is-error">{documentError}</p>
            ) : recentDocuments.length === 0 ? (
              <div className="empty-panel-state">
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="1.5">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                  <polyline points="14 2 14 8 20 8"></polyline>
                </svg>
                <p>No files yet.</p>
                <button className="button button-secondary" type="button" onClick={onOpenDocuments}>
                  Add your first document
                </button>
              </div>
            ) : (
              <ul className="recent-list">
                {recentDocuments.map((document) => (
                  <li key={document.id}>
                    <div className="recent-doc-info">
                      <strong>{document.filename}</strong>
                      <span>
                        {document.subject || "General Subject"}
                        {document.unit ? ` • ${document.unit}` : ""}
                      </span>
                    </div>
                    <span className={`status-pill is-${document.status}`}>{document.status}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className="content-panel workflow-panel" aria-labelledby="workflow-title">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Four simple steps</p>
              <h2 id="workflow-title">How it works</h2>
            </div>
          </div>
          <div className="panel-scroll-body">
            <ol className="workflow-list">
              <li className={documents.length > 0 ? "is-complete" : ""}>
                <span className="workflow-step-num">1</span>
                <div>
                  <strong>Upload course materials</strong>
                  <small>Add PDF, Word, or PowerPoint files.</small>
                </div>
              </li>
              <li className={ready > 0 ? "is-complete" : ""}>
                <span className="workflow-step-num">2</span>
                <div>
                  <strong>Create questions</strong>
                  <small>Create questions from your files.</small>
                </div>
              </li>
              <li className="is-active-step">
                <span className="workflow-step-num">3</span>
                <div>
                  <strong>Review questions</strong>
                  <small>Approve questions for your paper.</small>
                </div>
              </li>
              <li>
                <span className="workflow-step-num">4</span>
                <div>
                  <strong>Build your paper</strong>
                  <small>Choose questions and download your paper.</small>
                </div>
              </li>
            </ol>
          </div>
        </section>
      </section>
=======
          </article>
        ))}
      </div>
      <div className="setup-note">
        <span aria-hidden="true">✦</span>
        <div>
          <strong>Want to use your AI model?</strong>
          <p>
            Add your model and API key in Settings. You can also start with free
            offline templates.
          </p>
        </div>
        <button
          className="button button-secondary"
          onClick={() => onNavigate("settings")}
        >
          Open settings
        </button>
      </div>
>>>>>>> 1a813fb4eaff5c2916cba797b388b19cb15c96ad
    </div>
  );
}
