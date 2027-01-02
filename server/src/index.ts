import cors from "cors";
import express from "express";
import helmet from "helmet";
import { connectDatabase, closeDatabase } from "./database.js";
import { requireAuthentication, requireTeacherAdmin } from "./auth.js";

const app = express();
const port = Number(process.env.PORT ?? 10000);
const allowedOrigins = new Set(
  (process.env.CORS_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)
);

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) {
      callback(null, true);
      return;
    }
    callback(new Error("Origin is not allowed by CORS."));
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Authorization", "Content-Type"]
}));
app.use(express.json({ limit: "1mb" }));

app.get("/health/live", (_req, res) => {
  res.status(200).json({ status: "ok", service: "class-nexus-api" });
});

app.get("/health/ready", async (_req, res) => {
  try {
    await connectDatabase();
    res.status(200).json({ status: "ready", database: "connected" });
  } catch {
    res.status(503).json({ status: "not-ready", database: "unavailable" });
  }
});

app.get("/v1/me", requireAuthentication, (req, res) => {
  res.json({ user: req.user });
});

app.get(
  "/v1/admin/health",
  requireAuthentication,
  requireTeacherAdmin,
  (_req, res) => {
    res.json({ status: "ok", access: "teacher-admin" });
  }
);

app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (error instanceof Error && error.message === "Origin is not allowed by CORS.") {
    res.status(403).json({ error: "Origin not allowed." });
    return;
  }
  console.error("Unhandled API error:", error);
  res.status(500).json({ error: "Internal server error." });
});

let server: ReturnType<typeof app.listen>;

async function start(): Promise<void> {
  await connectDatabase();
  server = app.listen(port, "0.0.0.0", () => {
    console.log(`Class Nexus API listening on port ${port}`);
  });
}

async function shutdown(signal: string): Promise<void> {
  console.log(`Received ${signal}; shutting down.`);
  server?.close(async () => {
    await closeDatabase();
    process.exit(0);
  });
}

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));

start().catch((error: unknown) => {
  console.error("API startup failed:", error);
  process.exit(1);
});
