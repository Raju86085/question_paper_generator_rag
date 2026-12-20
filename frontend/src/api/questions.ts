import { apiRequest } from "./client";

export type QuestionStatus = "pending" | "approved" | "rejected" | "duplicate";

export interface SavedQuestion {
  id: number;
  question_text: string;
  question_type: string;
  options: string[] | null;
  correct_answer: string | null;
  marks: number;
  difficulty: string;
  bloom_level: string;
  source_chunk_ids: number[];
  status: QuestionStatus;
}

export function getQuestions() {
  return apiRequest<SavedQuestion[]>("/questions");
}

export function approveQuestion(questionId: number) {
  return apiRequest<SavedQuestion>(`/questions/${questionId}/approve`, { method: "POST" });
}
