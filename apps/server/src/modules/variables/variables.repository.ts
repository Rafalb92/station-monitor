import { prisma } from "../../db/prisma.js";
import type { Prisma } from "../../generated/prisma/client.js";

interface LockedVariableRow {
  key: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  value: number;
}

export const variablesRepository = {
  findAll() {
    return prisma.variable.findMany({ orderBy: { key: "asc" } });
  },

  /**
   * Reads the variable and locks its row until the transaction ends.
   * A concurrent change of the same variable waits instead of reading a stale value.
   */
  async lockByKey(tx: Prisma.TransactionClient, key: string) {
    const rows = await tx.$queryRaw<LockedVariableRow[]>`
      SELECT key, unit, min, max, step, value
      FROM variables
      WHERE key = ${key}
      FOR UPDATE
    `;
    return rows[0];
  },

  updateValue(
    tx: Prisma.TransactionClient,
    key: string,
    value: number,
    stationId: number,
  ) {
    return tx.variable.update({
      where: { key },
      data: { value, updatedByStationId: stationId },
    });
  },

  createChange(
    tx: Prisma.TransactionClient,
    data: {
      variableKey: string;
      oldValue: number;
      newValue: number;
      stationId: number;
    },
  ) {
    return tx.variableChange.create({ data });
  },
};
