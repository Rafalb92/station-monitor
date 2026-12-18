import { prisma } from "../../src/db/prisma.js";
import { SEED_VARIABLES } from "../../prisma/seed-data.js";

/** Brings the test database back to the seeded state before every test. */
export async function resetDatabase() {
  // Safety net: this function truncates tables, so it must never touch a real database.
  if (!process.env.DATABASE_URL?.includes("_test")) {
    throw new Error("resetDatabase() can only run against a test database");
  }

  await prisma.$executeRaw`TRUNCATE TABLE variable_changes, stations, variables RESTART IDENTITY CASCADE`;
  await prisma.variable.createMany({ data: SEED_VARIABLES });
}
