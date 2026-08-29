import { apiRequest } from "./client";

export interface GeneratedQuestion {
  id: number | null;
  question_text: string;
  type: string;
  options: string[] | null;
  correct_answer: string | null;
  marks: number;
  difficulty: string;
  bloom_level: string;
  source_chunk_ids: number[];
}

export interface GenerateQuestionInput {
  subject_id?: number;
  unit?: string;
  topic?: string;
  question_type: string;
  difficulty: string;
  bloom_level: string;
  marks: number;
  count: number;
}

export function generateQuestions(input: GenerateQuestionInput) {
  return apiRequest<{ questions: GeneratedQuestion[]; provider: string }>("/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

export function approveQuestion(questionId: number) {
  return apiRequest<GeneratedQuestion>(`/questions/${questionId}/approve`, { method: "POST" });
}
