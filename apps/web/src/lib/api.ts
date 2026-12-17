import type { VariableDto } from "@station-monitor/shared";

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(path, {
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error(`Request to ${path} failed with status ${response.status}`);
  }

  return (await response.json()) as T;
}

export function fetchVariables(): Promise<VariableDto[]> {
  return getJson<VariableDto[]>("/api/variables");
}
