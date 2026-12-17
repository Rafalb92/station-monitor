import type {
  HistoryPage,
  StationDto,
  VariableDto,
} from "@station-monitor/shared";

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

export function fetchStations(): Promise<StationDto[]> {
  return getJson<StationDto[]>("/api/stations");
}

interface HistoryParams {
  limit?: number;
  variable?: string;
  station?: number;
  before?: number;
}

export function fetchHistory(params: HistoryParams = {}): Promise<HistoryPage> {
  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) {
      search.set(key, String(value));
    }
  }

  const query = search.toString();
  return getJson<HistoryPage>(query ? `/api/history?${query}` : "/api/history");
}
