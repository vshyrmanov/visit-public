import type { ApiErrorBody, ApiErrorCode } from "@/api/types";

const API_BASE = "/api";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function isApiError(err: unknown, code?: ApiErrorCode): err is ApiError {
  return err instanceof ApiError && (code === undefined || err.code === code);
}

const REFRESHABLE = new Set<string>(["TOKEN_EXPIRED", "UNAUTHENTICATED"]);

const NO_REFRESH_PATHS = new Set(["/auth/login", "/auth/refresh", "/auth/logout"]);

let refreshInFlight: Promise<boolean> | null = null;

function refreshSession(): Promise<boolean> {
  refreshInFlight ??= fetch(`${API_BASE}/auth/refresh`, { method: "POST" })
    .then((res) => res.ok)
    .catch(() => false)
    .finally(() => {
      refreshInFlight = null;
    });
  return refreshInFlight;
}

let sessionLostHandler: (() => void) | null = null;

export function onSessionLost(handler: () => void): void {
  sessionLostHandler = handler;
}

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
};

async function toApiError(res: Response): Promise<ApiError> {
  try {
    const data = (await res.json()) as Partial<ApiErrorBody>;
    if (data.error && typeof data.error.code === "string") {
      return new ApiError(res.status, data.error.code, data.error.message, data.error.details);
    }
  } catch {
  }
  return new ApiError(res.status, "BAD_RESPONSE", `Неочікувана відповідь сервера (${res.status})`);
}

async function send(path: string, options: RequestOptions): Promise<Response> {
  const { method = "GET", body, signal } = options;
  try {
    return await fetch(`${API_BASE}${path}`, {
      method,
      signal,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new ApiError(0, "NETWORK_ERROR", "Немає з'єднання з сервером");
  }
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  let res = await send(path, options);

  if (!res.ok) {
    let error = await toApiError(res);

    if (res.status === 401 && REFRESHABLE.has(error.code) && !NO_REFRESH_PATHS.has(path)) {
      const refreshed = await refreshSession();

      if (refreshed) {
        res = await send(path, options);
        if (!res.ok) error = await toApiError(res);
      } else {
        sessionLostHandler?.();
      }
    }

    if (
      !res.ok &&
      res.status === 401 &&
      (error.code === "SESSION_REVOKED" || error.code === "TOKEN_INVALID") &&
      !NO_REFRESH_PATHS.has(path)
    ) {
      sessionLostHandler?.();
    }

    if (!res.ok) throw error;
  }

  if (res.status === 204) return undefined as T;

  try {
    return (await res.json()) as T;
  } catch {
    throw new ApiError(res.status, "BAD_RESPONSE", "Сервер повернув невалідний JSON");
  }
}
