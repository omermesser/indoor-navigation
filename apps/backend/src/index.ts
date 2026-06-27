import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import type { ApiErrorPayload } from "@indoor/map-types";

import { config } from "./config.js";
import { closeDbConnection } from "./lib/mongodb.js";
import authRouter from "./routes/auth.js";
import mapsRouter from "./routes/maps.js";
import editorRouter from "./routes/editor.js";
import { ApiError } from "./errors.js";
import { seedTinyMapData } from "./seed/seed-db.js";

const app = express();
const port = config.port;

app.use(
  cors({
    origin: config.webOrigin,
    credentials: true,
    maxAge: 86400,
  }),
);
app.use(express.json());
app.use(cookieParser());

// Ensure database connection
import { connectToDatabase } from "./lib/mongodb.js";
await connectToDatabase();

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

app.use("/api/auth", authRouter);
app.use("/api", mapsRouter);
app.use("/api", editorRouter);

// Serve built static web app if available (production monorepo deployment)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const webDistPath = path.resolve(__dirname, "../../web/dist");

if (fs.existsSync(webDistPath)) {
  app.use(express.static(webDistPath));
  app.use((req, res, next) => {
    if (
      req.method !== "GET" ||
      req.path.startsWith("/api/") ||
      req.path === "/health"
    ) {
      next();
      return;
    }
    res.sendFile(path.join(webDistPath, "index.html"));
  });
}

app.use(
  (
    error: unknown,
    _req: express.Request,
    res: express.Response<ApiErrorPayload>,
    _next: express.NextFunction,
  ) => {
    if (error instanceof ApiError) {
      res.status(error.statusCode).json({
        error: {
          code: error.code,
          message: error.message,
        },
      });
      return;
    }

    // A malformed id (not a valid ObjectId) reaches Mongoose as a CastError;
    // treat it as "not found" rather than a server error.
    if ((error as { name?: string })?.name === "CastError") {
      res.status(404).json({
        error: { code: "NOT_FOUND", message: "Resource not found" },
      });
      return;
    }

    console.error(error);
    res.status(500).json({
      error: {
        code: "INTERNAL_ERROR",
        message: "Unexpected server error",
      },
    });
  },
);

if (config.seedOnStartup) {
  await seedTinyMapData();
  console.log("Tiny seed applied");
}

const server = app.listen(port, () => {
  console.log(`backend listening on http://localhost:${port}`);
});

async function shutdown(signal: string): Promise<void> {
  console.log(`${signal} received, shutting down backend`);
  server.close(async () => {
    await closeDbConnection();
    process.exit(0);
  });
}

process.on("SIGINT", () => {
  void shutdown("SIGINT");
});

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});
