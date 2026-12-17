import http from "node:http";
import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { prisma } from "./db/prisma.js";
import { createSocketServer } from "./realtime/socket.js";

const app = createApp();

// One HTTP server shared by Express (REST) and Socket.IO (realtime).
const server = http.createServer(app);
const io = createSocketServer(server);

server.listen(env.PORT, env.HOST, () => {
  console.log(
    `Server listening on http://localhost:${env.PORT} (${env.NODE_ENV})`,
  );
});

// Graceful shutdown - hosting platforms send SIGTERM before stopping the process.
function shutdown(signal: NodeJS.Signals) {
  console.log(`${signal} received, shutting down...`);

  // Closes all socket connections and the underlying HTTP server.
  void io.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });

  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
