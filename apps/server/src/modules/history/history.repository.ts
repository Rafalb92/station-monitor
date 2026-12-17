import type { HistoryQuery } from "@station-monitor/shared";
import { prisma } from "../../db/prisma.js";

export const historyRepository = {
  /** Fetches one extra row to know whether another page exists. */
  findPage(query: HistoryQuery) {
    return prisma.variableChange.findMany({
      where: {
        variableKey: query.variable,
        stationId: query.station,
        id: query.before === undefined ? undefined : { lt: query.before },
      },
      orderBy: { id: "desc" },
      take: query.limit + 1,
    });
  },
};
