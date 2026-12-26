import { assertJwtSecret, createApp } from "./app";
import { env } from "./config/env";
import { openDatabase } from "./db/database";
import type { SignOptions } from "jsonwebtoken";

try {
  assertJwtSecret(env.jwtSecret);
  const database = openDatabase();
  const app = createApp({
    database,
    jwtSecret: env.jwtSecret,
    jwtExpiresIn: env.jwtExpiresIn as SignOptions["expiresIn"],
    corsOrigin: env.frontendUrl,
    secureCookies: env.nodeEnv === "production"
  });

  const server = app.listen(env.port, () => {
    console.log(`AI EDU API listening on http://localhost:${env.port}`);
  });

  function shutdown(): void {
    server.close(() => {
      database.close();
    });
  }

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
} catch (error) {
  console.error("Application startup failed", {
    errorName: error instanceof Error ? error.name : "Unknown"
  });
  process.exitCode = 1;
}
