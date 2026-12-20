import { getSubjects } from "./subjects";
import { apiRequest } from "./client";
import type {
  DocumentRecord,
  DocumentStatus,
  UploadDocumentInput,
  UploadDocumentResult,
} from "../types/documents";

type UnknownRecord = Record<string, unknown>;

function asRecord(value: unknown): UnknownRecord | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as UnknownRecord)
    : null;
}

function asString(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) {
    return value.trim();
  }

  if (typeof value === "number") {
    return String(value);
  }

  return null;
}

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  return null;
}

function normalizeStatus(value: unknown): DocumentStatus {
  const status = asString(value)?.toLowerCase();

  if (status === "uploaded" || status === "processing" || status === "ready" || status === "failed") {
    return status;
  }

  return "unknown";
}

function pickDocumentRows(payload: unknown): unknown[] {
  if (Array.isArray(payload)) {
    return payload;
  }

  const record = asRecord(payload);
  if (!record) {
    return [];
  }

  for (const key of ["documents", "items", "data"]) {
    if (Array.isArray(record[key])) {
      return record[key] as unknown[];
    }
  }

  return [];
}

function normalizeDocument(value: unknown, index: number): DocumentRecord {
  const record = asRecord(value) || {};
  const metadata = asRecord(record.metadata) || {};

  return {
    id: asString(record.document_id) || asString(record.id) || `document-${index + 1}`,
    filename:
      asString(record.filename) ||
      asString(record.original_filename) ||
      asString(metadata.filename) ||
      "Untitled document",
    subject:
      asString(record.subject) ||
      asString(record.subject_name) ||
      asString(record.subject_id) ||
      asString(metadata.subject) ||
      asString(metadata.subject_id),
    subjectId: asString(record.subject_id),
    errorMessage: asString(record.error_message),
    unit: asString(record.unit) || asString(metadata.unit),
    sourceType:
      asString(record.source_type) ||
      asString(record.sourceType) ||
      asString(metadata.source_type),
    status: normalizeStatus(record.status),
    pageCount: asNumber(record.page_count) || asNumber(metadata.page_count),
    createdAt:
      asString(record.created_at) ||
      asString(record.uploaded_at) ||
      asString(record.createdAt) ||
      asString(metadata.created_at),
  };
}

export async function getDocuments(): Promise<DocumentRecord[]> {
  const subjects = await getSubjects();
  const names = new Map(subjects.map((subject) => [String(subject.id), subject.name]));
  const rows: unknown[] = [];
  let skip = 0;
  while (true) {
    const payload = await apiRequest<{ items: unknown[]; total: number }>(`/documents?limit=200&skip=${skip}`);
    rows.push(...pickDocumentRows(payload));
    skip += payload.items.length;
    if (skip >= payload.total || !payload.items.length) break;
  }
  return rows.map(normalizeDocument).map((document) => ({ ...document, subject: document.subjectId ? names.get(document.subjectId) || document.subject : null }));
}

export async function uploadDocument(input: UploadDocumentInput): Promise<UploadDocumentResult> {
  const formData = new FormData();
  formData.append("file", input.file);

  if (input.subjectId?.trim()) {
    formData.append("subject_id", input.subjectId.trim());
  }

  if (input.unit?.trim()) {
    formData.append("unit", input.unit.trim());
  }

  formData.append("source_type", input.sourceType);

  const payload = await apiRequest<unknown>("/documents/upload", {
    method: "POST",
    body: formData,
  });
  const record = asRecord(payload) || {};

  return {
    documentId: asString(record.document_id) || asString(record.id) || "new-document",
    status: normalizeStatus(record.status),
  };
}
