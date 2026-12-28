export type ServiceStatus = "ok" | "unavailable";

export type Readiness = {
  status: ServiceStatus;
  database: ServiceStatus;
  queue: ServiceStatus;
  ai: ServiceStatus;
};

const isStatus = (value: unknown): value is ServiceStatus =>
  value === "ok" || value === "unavailable";

export function isReadiness(value: unknown): value is Readiness {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return ["status", "database", "queue", "ai"].every((key) => isStatus(record[key]));
}

/** The API answers 503 with the same body when a service is down, so read it either way. */
export async function fetchReadiness(): Promise<Readiness> {
  const response = await fetch("/api/v1/health/ready", { cache: "no-store" });
  const body: unknown = await response.json();
  if (!isReadiness(body)) throw new Error(`Unexpected health response (${response.status})`);
  return body;
}
