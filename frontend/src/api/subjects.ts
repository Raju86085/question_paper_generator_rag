import { apiRequest } from "./client";
export interface Subject {
  id: number;
  name: string;
  code: string | null;
}
export async function getSubjects(): Promise<Subject[]> {
  const subjects: Subject[] = [];
  let skip = 0;
  while (true) {
    const result = await apiRequest<{ items: Subject[]; total: number }>(
      `/subjects?limit=200&skip=${skip}`,
    );
    subjects.push(...result.items);
    skip += result.items.length;
    if (skip >= result.total || !result.items.length) return subjects;
  }
}
