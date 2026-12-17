import type { StationDto } from "@station-monitor/shared";
import { stationsRepository } from "./stations.repository.js";

export async function listStations(): Promise<StationDto[]> {
  const stations = await stationsRepository.findAll();

  return stations.map((station) => ({
    id: station.id,
    name: station.name,
    lastSeenAt: station.lastSeenAt.toISOString(),
  }));
}
