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
            </div>
            <h3>{step.title}</h3>
            <p>{step.text}</p>
            <button
              className="text-button"
              onClick={() => onNavigate(step.view)}
            >
              {step.action} →
            </button>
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
    </div>
  );
}
