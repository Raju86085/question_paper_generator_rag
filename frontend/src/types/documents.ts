export type DocumentStatus = "uploaded" | "processing" | "ready" | "failed" | "unknown";

export interface DocumentRecord {
  id: string;
  filename: string;
  subject: string | null;
  subjectId: string | null;
  errorMessage: string | null;
  unit: string | null;
  sourceType: string | null;
  status: DocumentStatus;
  pageCount: number | null;
  createdAt: string | null;
}

export interface UploadDocumentInput {
  file: File;
  subjectId?: string;
  unit?: string;
  sourceType: string;
}

export interface UploadDocumentResult {
  documentId: string;
  status: DocumentStatus;
}
