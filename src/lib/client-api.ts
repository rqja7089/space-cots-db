import type { AuthUser } from "@/lib/types";

const AUTH_KEY = "space-cots-auth";
const COMPARE_KEY = "space-cots-compare";

export function getStoredAuth(): AuthUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export function setStoredAuth(user: AuthUser | null) {
  if (typeof window === "undefined") return;
  if (!user) localStorage.removeItem(AUTH_KEY);
  else localStorage.setItem(AUTH_KEY, JSON.stringify(user));
}

export function getCompareIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(COMPARE_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function setCompareIds(ids: string[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(COMPARE_KEY, JSON.stringify(ids.slice(0, 4)));
}

export function toggleCompareId(id: string): string[] {
  const current = getCompareIds();
  const next = current.includes(id)
    ? current.filter((x) => x !== id)
    : current.length >= 4
      ? current
      : [...current, id];
  setCompareIds(next);
  return next;
}

export class ApiError extends Error {
  status: number;
  details?: unknown;
  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const auth = getStoredAuth();
  const headers = new Headers(init.headers);

  if (!(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (auth) {
    headers.set("X-User-Id", auth.id);
    headers.set("X-User-Email", auth.email);
    headers.set("X-User-Role", auth.role);
  }

  const res = await fetch(path, { ...init, headers });

  if (res.status === 204) return undefined as T;

  const contentType = res.headers.get("content-type") ?? "";
  if (
    contentType.includes(
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ) ||
    contentType.includes("application/octet-stream")
  ) {
    if (!res.ok) throw new ApiError("Download failed", res.status);
    return (await res.blob()) as T;
  }

  const data = contentType.includes("application/json")
    ? await res.json()
    : await res.text();

  if (!res.ok) {
    const message =
      typeof data === "object" && data && "error" in data
        ? String((data as { error: string }).error)
        : "Request failed";
    throw new ApiError(
      message,
      res.status,
      typeof data === "object" ? (data as { details?: unknown }).details : undefined,
    );
  }

  return data as T;
}
