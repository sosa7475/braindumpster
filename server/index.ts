import "dotenv/config";
import express, { type ErrorRequestHandler } from "express";

import dumpsRouter from "./routes/dumps";
import transcribeRouter from "./routes/transcribe";
import summarizeRouter from "./routes/summarize";
import speakRouter from "./routes/speak";
import linksRouter from "./routes/links";
import graphRouter from "./routes/graph";
import { isClaudeAvailable } from "./services/claude";
import { isElevenLabsAvailable } from "./services/elevenlabs";

const app = express();
app.use(express.json({ limit: "2mb" }));

// CORS — open for the mobile app; tighten in prod by checking origin.
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization, X-Device-ID",
  );
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, PATCH, DELETE, OPTIONS",
  );
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    features: {
      transcribe: Boolean(process.env.OPENAI_API_KEY),
      summarize: isClaudeAvailable(),
      tts: isElevenLabsAvailable(),
    },
  });
});

app.use("/api/transcribe", transcribeRouter);
app.use("/api/summarize", summarizeRouter);
app.use("/api/speak", speakRouter);
app.use("/api/dumps", dumpsRouter);
app.use("/api/links", linksRouter);
app.use("/api/graph", graphRouter);

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  console.error("[error]", err);
  const status = (err as { status?: number }).status ?? 500;
  res.status(status).json({
    error: err instanceof Error ? err.message : "internal error",
  });
};
app.use(errorHandler);

const port = Number(process.env.PORT ?? 3001);
app.listen(port, () => {
  console.log(`braindump api listening on :${port}`);
});
