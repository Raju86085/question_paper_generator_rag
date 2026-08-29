import { apiRequest } from "./client";

export async function checkHealth(): Promise<void> {
  await apiRequest<unknown>("/health");
}
