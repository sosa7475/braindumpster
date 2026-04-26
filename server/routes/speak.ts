import { Router } from "express";
import { z } from "zod";
import { isElevenLabsAvailable, synthesizeSpeech } from "../services/elevenlabs";

const router = Router();

const Body = z.object({
  text: z.string().min(1).max(5000),
  voice_id: z.string().optional(),
});

router.post("/", async (req, res, next) => {
  try {
    if (!isElevenLabsAvailable()) {
      return res.status(501).json({ error: "ELEVENLABS_API_KEY not configured" });
    }
    const { text, voice_id } = Body.parse(req.body);
    const audio = await synthesizeSpeech(text, voice_id);
    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Content-Length", audio.length.toString());
    res.send(audio);
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.flatten() });
    }
    next(err);
  }
});

export default router;
