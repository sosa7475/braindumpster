import { Router } from "express";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/client";
import { dumpLinks, dumps } from "../db/schema";
import { deviceAuth } from "../middleware/device";

const router = Router();

router.use(deviceAuth);

const Body = z.object({
  sourceDumpId: z.string().uuid(),
  targetDumpId: z.string().uuid(),
  relationshipLabel: z.string().optional(),
  strength: z.number().min(0).max(1).optional(),
});

router.post("/", async (req, res, next) => {
  try {
    const body = Body.parse(req.body);

    // Ensure both dumps belong to the user.
    const owned = await db
      .select({ id: dumps.id })
      .from(dumps)
      .where(
        and(
          eq(dumps.userId, req.userId!),
          inArray(dumps.id, [body.sourceDumpId, body.targetDumpId]),
        ),
      );

    if (owned.length !== 2) {
      return res.status(403).json({ error: "both dumps must belong to user" });
    }

    const [link] = await db
      .insert(dumpLinks)
      .values({
        sourceDumpId: body.sourceDumpId,
        targetDumpId: body.targetDumpId,
        relationshipLabel: body.relationshipLabel ?? null,
        strength: body.strength ?? 1.0,
      })
      .returning();

    res.status(201).json(link);
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.flatten() });
    }
    next(err);
  }
});

export default router;
