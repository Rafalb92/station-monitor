import type { Prisma } from "../../generated/prisma/client.js";

export const stationsRepository = {
  /**
   * Registers the station on first contact and refreshes its last activity.
   * Accepts both the main client and a transaction client.
   */
  touch(db: Prisma.TransactionClient, stationId: number) {
    return db.station.upsert({
      where: { id: stationId },
      create: { id: stationId },
      update: { lastSeenAt: new Date() },
    });
  },
};
