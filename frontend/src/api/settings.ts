import { apiRequest } from "./client";

export interface AISettings {
  provider: "template" | "openai";
  model: string;
  api_key_configured: boolean;
}

export function getAISettings() {
  return apiRequest<AISettings>("/settings/ai");
}

export function saveAISettings(input: {
  provider: AISettings["provider"];
  model: string;
  api_key?: string;
  clear_api_key: boolean;
}) {
  return apiRequest<AISettings>("/settings/ai", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}
