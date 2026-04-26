import { Router } from "express";
import multer from "multer";
import { transcribeAudio } from "../services/whisper";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 }, // 25 MB Whisper cap
});

const router = Router();

router.post("/", upload.single("audio"), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "audio file required (field name: audio)" });
    }
    const filename = req.file.originalname || "audio.m4a";
    const transcript = await transcribeAudio(req.file.buffer, filename);
    res.json({ transcript });
  } catch (err) {
    next(err);
  }
});

export default router;
