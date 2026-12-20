import { DashboardStats } from "../components/dashboard/DashboardStats";
import type { DocumentRecord } from "../types/documents";

interface DashboardPageProps {
  documents: DocumentRecord[];
  documentError: string | null;
  isLoading: boolean;
  onOpenDocuments: () => void;
}

export function DashboardPage({
  documents,
  documentError,
  isLoading,
  onOpenDocuments,
}: DashboardPageProps) {
  const ready = documents.filter((document) => document.status === "ready").length;
  const processing = documents.filter((document) => document.status === "processing").length;
  const failed = documents.filter((document) => document.status === "failed").length;
  const recentDocuments = documents.slice(0, 5);

  return (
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
            </div>
            <button className="text-button" type="button" onClick={onOpenDocuments}>
              View all materials &rarr;
            </button>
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
    </div>
  );
}
