import http from "node:http";
import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { prisma } from "./db/prisma.js";

const app = createApp();

// A plain HTTP server so Socket.IO can attach to the same port later.
const server = http.createServer(app);

server.listen(env.PORT, env.HOST, () => {
  console.log(
    `Server listening on http://localhost:${env.PORT} (${env.NODE_ENV})`,
  );
});

// Graceful shutdown - hosting platforms send SIGTERM before stopping the process.
function shutdown(signal: NodeJS.Signals) {
  console.log(`${signal} received, shutting down...`);

  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });

  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
