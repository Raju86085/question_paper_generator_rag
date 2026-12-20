import { apiRequest } from "./client";

export type QuestionStatus = "pending" | "approved" | "rejected" | "duplicate";

<<<<<<< HEAD
export interface SavedQuestion {
  id: number;
=======
export interface QuestionRecord {
  id: number;
  subject_id: number | null;
  unit: string | null;
>>>>>>> 1a813fb4eaff5c2916cba797b388b19cb15c96ad
  question_text: string;
  question_type: string;
  options: string[] | null;
  correct_answer: string | null;
  marks: number;
  difficulty: string;
  bloom_level: string;
  source_chunk_ids: number[];
  status: QuestionStatus;
<<<<<<< HEAD
}

export function getQuestions() {
  return apiRequest<SavedQuestion[]>("/questions");
}

export function approveQuestion(questionId: number) {
  return apiRequest<SavedQuestion>(`/questions/${questionId}/approve`, { method: "POST" });
=======
  duplicate_of_id: number | null;
  created_at: string;
  updated_at: string;
}

export interface QuestionFilters {
  status?: QuestionStatus;
  unit?: string;
  subjectId?: number;
}

export function getQuestions(filters: QuestionFilters = {}) {
  const params = new URLSearchParams();
  if (filters.status) params.set("status", filters.status);
  if (filters.unit?.trim()) params.set("unit", filters.unit.trim());
  if (filters.subjectId) params.set("subject_id", String(filters.subjectId));

  const query = params.toString();
  return apiRequest<QuestionRecord[]>(`/questions${query ? `?${query}` : ""}`);
}

export function approveQuestion(questionId: number) {
  return apiRequest<QuestionRecord>(`/questions/${questionId}/approve`, { method: "POST" });
}

export function rejectQuestion(questionId: number) {
  return apiRequest<QuestionRecord>(`/questions/${questionId}/reject`, { method: "POST" });
}

export function updateQuestion(
  questionId: number,
  changes: { question_text?: string; correct_answer?: string | null; marks?: number },
) {
  return apiRequest<QuestionRecord>(`/questions/${questionId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(changes),
  });
>>>>>>> 1a813fb4eaff5c2916cba797b388b19cb15c96ad
}
