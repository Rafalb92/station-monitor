import type { Prisma } from "../../generated/prisma/client.js";

export const stationsRepository = {
  /** Registers the station on first contact and refreshes its last activity. */
  touch(tx: Prisma.TransactionClient, stationId: number) {
    return tx.station.upsert({
      where: { id: stationId },
      create: { id: stationId },
      update: { lastSeenAt: new Date() },
    });
  },
};
