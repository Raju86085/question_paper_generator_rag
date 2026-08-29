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

export function assemblePaper(input: { total_marks: number; type_mix: Record<string, number>; unit_weightage: Record<string, number> }) {
  return apiRequest<PaperResult>("/papers/assemble", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ blueprint: { ...input, difficulty_ratio: {} } }),
  });
}

export function paperExportUrl(paperId: number, format: "pdf" | "docx") {
  return `${API_BASE_URL}/papers/${paperId}/export?format=${format}`;
}
