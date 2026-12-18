import { defineConfig } from "vitest/config";
import { TEST_DATABASE_URL } from "./test/test-database.js";

export default defineConfig({
  test: {
    environment: "node",
    include: ["test/**/*.test.ts"],
    // Set before application modules load, so env.ts and Prisma use the test database.
    env: {
      NODE_ENV: "test",
      DATABASE_URL: TEST_DATABASE_URL,
    },
    globalSetup: ["./test/global-setup.ts"],
    // All test files share one database, so they must not run at the same time.
    fileParallelism: false,
  },
});
