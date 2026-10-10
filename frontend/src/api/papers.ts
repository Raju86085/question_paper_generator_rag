import { apiRequest, API_BASE_URL } from "./client";

export interface PaperQuestion {
  position: number;
  section: string;
  question_id: number;
  question_text: string;
  marks: number;
  question_type: string;
  options: string[] | null;
  correct_answer: string | null;
}

export interface PaperResult {
  paper_id: number;
  total_marks: number;
  warnings: string[];
  questions: PaperQuestion[];
}

export function assemblePaper(input: { subject_id: number; total_marks: number; type_mix: Record<string, number>; unit_weightage: Record<string, number> }) {
  return apiRequest<PaperResult>("/papers/assemble", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ subject_id: input.subject_id, blueprint: { total_marks: input.total_marks, type_mix: input.type_mix, unit_weightage: input.unit_weightage, difficulty_ratio: {} } }),
  });
}

export function paperExportUrl(paperId: number, format: "pdf" | "docx", includeAnswerKey = false) {
  return `${API_BASE_URL}/papers/${paperId}/export?format=${format}&include_answer_key=${includeAnswerKey}`;
}
