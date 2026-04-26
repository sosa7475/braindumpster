import { Router } from "express";
import { z } from "zod";
import { isClaudeAvailable, summarizeTranscript } from "../services/claude";

const router = Router();

const Body = z.object({
  transcript: z.string().min(1),
});

router.post("/", async (req, res, next) => {
  try {
    if (!isClaudeAvailable()) {
      return res.status(501).json({ error: "ANTHROPIC_API_KEY not configured" });
    }
    const { transcript } = Body.parse(req.body);
    const result = await summarizeTranscript(transcript);
    res.json(result);
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.flatten() });
    }
    next(err);
  }
});

export default router;
