/** Separate database in the local Docker container - never the development or production one. */
export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  "postgresql://app:app@localhost:5434/station_monitor_test";
