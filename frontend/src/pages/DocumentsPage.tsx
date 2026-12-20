import { useMemo, useState } from "react";
import { DocumentTable } from "../components/documents/DocumentTable";
import { DocumentUploader } from "../components/documents/DocumentUploader";
import type { DocumentRecord, DocumentStatus, UploadDocumentResult } from "../types/documents";

interface DocumentsPageProps {
  documents: DocumentRecord[];
  documentError: string | null;
  isLoading: boolean;
  onRetry: () => void;
  onUploaded: (result: UploadDocumentResult) => Promise<void>;
}

const statusOptions: Array<{ value: "all" | DocumentStatus; label: string }> = [
  { value: "all", label: "Any status" },
  { value: "uploaded", label: "Uploaded" },
  { value: "processing", label: "Processing" },
  { value: "ready", label: "Ready" },
  { value: "failed", label: "Failed" },
];

export function DocumentsPage({
  documents,
  documentError,
  isLoading,
  onRetry,
  onUploaded,
}: DocumentsPageProps) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | DocumentStatus>("all");

  const filteredDocuments = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();

    return documents.filter((document) => {
      const matchesStatus = status === "all" || document.status === status;
      const searchableText = [document.filename, document.subject, document.unit, document.sourceType]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase();

      return matchesStatus && (!query || searchableText.includes(query));
    });
  }, [documents, search, status]);

  return (
    <div className="page-content documents-page-content">
      <div className="documents-split-layout">
        {/* Left Column: Upload Box */}
        <DocumentUploader onUploaded={onUploaded} />

        {/* Right Column: Library Table */}
        <section className="content-panel library-panel" aria-labelledby="library-title">
          <div className="panel-heading panel-heading-inline">
            <div>
<<<<<<< HEAD
              <p className="eyebrow">Your files</p>
              <h2 id="library-title">Study materials</h2>
=======
              <p className="eyebrow">YOUR LIBRARY</p>
              <h2 id="library-title">Your study materials</h2>
>>>>>>> 1a813fb4eaff5c2916cba797b388b19cb15c96ad
            </div>
            <span className="badge-counter">{filteredDocuments.length} files</span>
          </div>

          <div className="filter-row">
            <div className="search-field-wrap">
              <svg className="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
              <input
                type="search"
                className="search-input"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by file, subject, or unit..."
              />
            </div>
            <select
              className="filter-select"
              value={status}
              onChange={(event) => setStatus(event.target.value as "all" | DocumentStatus)}
            >
              {statusOptions.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>

          <div className="panel-table-scroll">
            <DocumentTable
              documents={filteredDocuments}
              error={documentError}
              isLoading={isLoading}
              onRetry={onRetry}
            />
          </div>
        </section>
      </div>
    </div>
  );
}
