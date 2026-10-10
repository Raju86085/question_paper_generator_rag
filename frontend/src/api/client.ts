const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();

export const API_BASE_URL = (configuredBaseUrl || "http://localhost:8000/api").replace(/\/$/, "");

export class ApiError extends Error {
  readonly status: number | null;

  constructor(message: string, status: number | null = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function getErrorMessage(payload: unknown): string | null {
  if (typeof payload === "string" && payload.trim()) {
    return payload;
  }

  if (payload && typeof payload === "object") {
    const detail = "detail" in payload ? payload.detail : undefined;
    const message = "message" in payload ? payload.message : undefined;

    if (typeof detail === "string" && detail.trim()) {
      return detail;
    }

    if (Array.isArray(detail)) {
      return detail
        .map((item) => (item && typeof item === "object" && "msg" in item ? String(item.msg) : JSON.stringify(item)))
        .join("; ");
    }

    if (typeof message === "string" && message.trim()) {
      return message;
    }
  }

  return null;
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`, {
      ...init,
      headers: {
        Accept: "application/json",
        ...(localStorage.getItem("qp_access_token") ? { Authorization: `Bearer ${localStorage.getItem("qp_access_token")}` } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new ApiError("The API could not be reached. Check that the FastAPI server is running.");
  }

  const contentType = response.headers.get("content-type") || "";
  const payload: unknown = contentType.includes("application/json")
    ? await response.json().catch(() => null)
    : await response.text().catch(() => "");

  if (response.status === 401 && !path.startsWith("/auth/")) {
    window.dispatchEvent(new Event("qp-session-expired"));
  }

  if (!response.ok) {
    throw new ApiError(
      getErrorMessage(payload) || `Request failed with status ${response.status}.`,
      response.status,
    );
  }

  return payload as T;
}
