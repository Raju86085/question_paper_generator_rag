import type { DocumentRecord, DocumentStatus } from "../../types/documents";

interface DocumentTableProps {
  documents: DocumentRecord[];
  error: string | null;
  isLoading: boolean;
  onRetry: () => void;
}

const statusLabels: Record<DocumentStatus, string> = {
  uploaded: "Waiting…",
  processing: "Preparing…",
  ready: "Ready",
  failed: "Needs attention",
  unknown: "Unknown",
};

function formatDate(value: string | null): string {
  if (!value) {
    return "Not available";
  }

  const parsedDate = new Date(value);
  if (Number.isNaN(parsedDate.valueOf())) {
    return value;
  }

  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsedDate);
}

function labelForSourceType(value: string | null): string {
  if (!value) {
    return "Not specified";
  }

  return value.replace(/_/g, " ");
}

export function DocumentTable({ documents, error, isLoading, onRetry }: DocumentTableProps) {
  if (isLoading) {
    return (
      <div className="skeleton-stack" role="status" aria-busy="true" aria-label="Loading materials">
        <div className="skeleton-row" />
        <div className="skeleton-row" />
        <div className="skeleton-row" />
        <div className="skeleton-row" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="table-placeholder is-error" role="alert">
        <p>{error}</p>
        <button className="button button-secondary" type="button" onClick={onRetry}>
          Try again
        </button>
      </div>
    );
  }

  if (documents.length === 0) {
    return (
      <div className="table-placeholder">
        <strong>No study materials yet</strong>
        <p>Upload a file to get started.</p>
      </div>
    );
  }

  return (
    <div className="table-wrap">
      <table className="document-table">
        <thead>
          <tr>
<<<<<<< HEAD
            <th scope="col">File</th>
            <th scope="col">Subject / Unit</th>
            <th scope="col">Type</th>
=======
            <th scope="col">Document</th>
            <th scope="col">Subject & unit</th>
            <th scope="col">Source</th>
>>>>>>> 1a813fb4eaff5c2916cba797b388b19cb15c96ad
            <th scope="col">Status</th>
            <th scope="col">Uploaded</th>
          </tr>
        </thead>
        <tbody>
          {documents.map((document) => (
            <tr key={document.id}>
              <td>
                <div className="document-name">
                  <strong title={document.filename}>{document.filename}</strong>
                  <span>{document.pageCount ? `${document.pageCount} pages` : `ID: ${document.id}`}</span>
                </div>
              </td>
              <td>
                <span className="context-value">{document.subject || "No subject"}</span>
                <span className="context-value">{document.unit || "No unit"}</span>
              </td>
              <td className="source-cell">{labelForSourceType(document.sourceType)}</td>
              <td>
                <span className={`status-pill is-${document.status}`}>{statusLabels[document.status]}</span>
                {document.errorMessage && <p className="document-error">{document.errorMessage}</p>}
              </td>
              <td className="date-cell">{formatDate(document.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
