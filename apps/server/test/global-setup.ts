import { execSync } from "node:child_process";
import path from "node:path";
import pg from "pg";
import { TEST_DATABASE_URL } from "./test-database.js";

const SERVER_DIR = path.resolve(import.meta.dirname, "..");

/** Creates the test database on the first run. */
async function ensureDatabaseExists() {
  const url = new URL(TEST_DATABASE_URL);
  const databaseName = url.pathname.slice(1);
  url.pathname = "/postgres";

  const client = new pg.Client({ connectionString: url.toString() });
  await client.connect();

  try {
    const result = await client.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [databaseName],
    );

    if (result.rowCount === 0) {
      await client.query(`CREATE DATABASE "${databaseName}"`);
    }
  } finally {
    await client.end();
  }
}

/** Runs once before all test files: database + schema up to date. */
export default async function setup() {
  await ensureDatabaseExists();

  execSync("pnpm exec prisma migrate deploy", {
    cwd: SERVER_DIR,
    stdio: "inherit",
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
  });
}
