import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { NotFoundError, ValidationError } from "../src/common/errors.js";
import { prisma } from "../src/db/prisma.js";
import { applyVariableChange } from "../src/modules/variables/variables.service.js";
import { resetDatabase } from "./helpers/database.js";

beforeEach(resetDatabase);
afterAll(() => prisma.$disconnect());

describe("applyVariableChange", () => {
  it("updates the value, writes an audit entry and registers the station", async () => {
    const result = await applyVariableChange(3, {
      key: "pressure",
      value: 5.5,
    });

    expect(result?.variable).toMatchObject({
      key: "pressure",
      value: 5.5,
      updatedByStationId: 3,
    });
    expect(result?.change).toMatchObject({
      variableKey: "pressure",
      oldValue: 4.2,
      newValue: 5.5,
      stationId: 3,
    });
    expect(await prisma.variableChange.count()).toBe(1);
    expect(
      await prisma.station.findUnique({ where: { id: 3 } }),
    ).not.toBeNull();
  });

  it("returns null and writes nothing when the value does not change", async () => {
    const result = await applyVariableChange(3, {
      key: "pressure",
      value: 4.2,
    });

    expect(result).toBeNull();
    expect(await prisma.variableChange.count()).toBe(0);
  });

  it("rejects values outside the allowed range without writing anything", async () => {
    await expect(
      applyVariableChange(3, { key: "pressure", value: 50 }),
    ).rejects.toBeInstanceOf(ValidationError);

    const pressure = await prisma.variable.findUniqueOrThrow({
      where: { key: "pressure" },
    });
    expect(pressure.value).toBe(4.2);
    expect(await prisma.variableChange.count()).toBe(0);
  });

  it("rejects unknown variables", async () => {
    await expect(
      applyVariableChange(3, { key: "humidity", value: 10 }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("stores values without floating point noise", async () => {
    const result = await applyVariableChange(1, {
      key: "pressure",
      value: 0.1 + 0.2,
    });

    expect(result?.variable.value).toBe(0.3);
  });

  it("keeps the audit log consistent when two stations change the same variable at once", async () => {
    await Promise.all([
      applyVariableChange(1, { key: "temperature", value: 80 }),
      applyVariableChange(2, { key: "temperature", value: 90 }),
    ]);

    const [first, second] = await prisma.variableChange.findMany({
      orderBy: { id: "asc" },
    });
    const temperature = await prisma.variable.findUniqueOrThrow({
      where: { key: "temperature" },
    });

    // The second change must see the result of the first one, not the stale starting value.
    expect(first?.oldValue).toBe(65);
    expect(second?.oldValue).toBe(first?.newValue);
    expect(temperature.value).toBe(second?.newValue);
  });
});
