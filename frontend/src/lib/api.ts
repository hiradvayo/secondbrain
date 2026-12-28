/** The one place that talks to the API: same origin, cookies, and the CSRF header. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(`${status} ${code}`);
  }
}

export function readCookie(cookies: string, name: string): string {
  const match = cookies.split("; ").find((entry) => entry.startsWith(`${name}=`));
  return match ? match.slice(name.length + 1) : "";
}

type Options = { method?: "GET" | "POST" | "PATCH" | "DELETE"; body?: unknown };

export async function api<T = void>(path: string, { method = "GET", body }: Options = {}) {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (method !== "GET") headers["X-CSRF-Token"] = readCookie(document.cookie, "sb_csrf");

  let response: Response;
  try {
    response = await fetch(`/api/v1${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new ApiError(0, "network");
  }

  if (!response.ok) {
    const problem = (await response.json().catch(() => ({}))) as { code?: string };
    throw new ApiError(response.status, problem.code ?? "unknown");
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}
