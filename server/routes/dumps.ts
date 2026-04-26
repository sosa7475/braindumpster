import { Router } from "express";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/client";
import { dumpLinks, dumps } from "../db/schema";
import { deviceAuth } from "../middleware/device";
import { extractLinks, isClaudeAvailable } from "../services/claude";

const router = Router();

router.use(deviceAuth);

const CreateBody = z.object({
  rawTranscript: z.string().min(1),
  title: z.string().optional(),
  summary: z.string().optional(),
  tags: z.array(z.string()).optional(),
  audioUrl: z.string().url().optional(),
  durationSeconds: z.number().int().nonnegative().optional(),
  autoLink: z.boolean().optional().default(true),
});

const UpdateBody = z.object({
  title: z.string().nullable().optional(),
  summary: z.string().nullable().optional(),
  tags: z.array(z.string()).optional(),
});

router.get("/", async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(String(req.query.page ?? "1"), 10));
    const limit = Math.min(
      100,
      Math.max(1, parseInt(String(req.query.limit ?? "20"), 10)),
    );
    const offset = (page - 1) * limit;
    const search = typeof req.query.q === "string" ? req.query.q.trim() : "";

    const conditions = [eq(dumps.userId, req.userId!)];
    if (search) {
      conditions.push(
        or(
          ilike(dumps.rawTranscript, `%${search}%`),
          ilike(dumps.summary, `%${search}%`),
          ilike(dumps.title, `%${search}%`),
        )!,
      );
    }

    const rows = await db
      .select()
      .from(dumps)
      .where(and(...conditions))
      .orderBy(desc(dumps.createdAt))
      .limit(limit)
      .offset(offset);

    res.json({ page, limit, items: rows });
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const body = CreateBody.parse(req.body);

    const [created] = await db
      .insert(dumps)
      .values({
        userId: req.userId!,
        rawTranscript: body.rawTranscript,
        title: body.title ?? null,
        summary: body.summary ?? null,
        tags: body.tags ?? [],
        audioUrl: body.audioUrl ?? null,
        durationSeconds: body.durationSeconds ?? null,
      })
      .returning();

    // Auto-link in the background if enabled and Claude is available.
    if (body.autoLink && body.summary && isClaudeAvailable()) {
      autoLinkDump(req.userId!, created.id, body.summary).catch((err) => {
        console.error("[autoLink] failed", err);
      });
    }

    res.status(201).json(created);
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.flatten() });
    }
    next(err);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const [row] = await db
      .select()
      .from(dumps)
      .where(and(eq(dumps.id, req.params.id), eq(dumps.userId, req.userId!)))
      .limit(1);
    if (!row) return res.status(404).json({ error: "not found" });
    res.json(row);
  } catch (err) {
    next(err);
  }
});

router.patch("/:id", async (req, res, next) => {
  try {
    const body = UpdateBody.parse(req.body);
    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (body.title !== undefined) updates.title = body.title;
    if (body.summary !== undefined) updates.summary = body.summary;
    if (body.tags !== undefined) updates.tags = body.tags;

    const [row] = await db
      .update(dumps)
      .set(updates)
      .where(and(eq(dumps.id, req.params.id), eq(dumps.userId, req.userId!)))
      .returning();

    if (!row) return res.status(404).json({ error: "not found" });
    res.json(row);
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.flatten() });
    }
    next(err);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const result = await db
      .delete(dumps)
      .where(and(eq(dumps.id, req.params.id), eq(dumps.userId, req.userId!)))
      .returning({ id: dumps.id });
    if (result.length === 0) return res.status(404).json({ error: "not found" });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

router.get("/:id/links", async (req, res, next) => {
  try {
    // Ensure the source dump belongs to the user.
    const [owner] = await db
      .select({ id: dumps.id })
      .from(dumps)
      .where(and(eq(dumps.id, req.params.id), eq(dumps.userId, req.userId!)))
      .limit(1);
    if (!owner) return res.status(404).json({ error: "not found" });

    const rows = await db
      .select()
      .from(dumpLinks)
      .where(
        or(
          eq(dumpLinks.sourceDumpId, req.params.id),
          eq(dumpLinks.targetDumpId, req.params.id),
        ),
      );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

async function autoLinkDump(
  userId: string,
  newDumpId: string,
  newSummary: string,
) {
  const recent = await db
    .select({ id: dumps.id, summary: dumps.summary })
    .from(dumps)
    .where(and(eq(dumps.userId, userId), sql`${dumps.id} <> ${newDumpId}`))
    .orderBy(desc(dumps.createdAt))
    .limit(50);

  const candidates = recent
    .filter((r): r is { id: string; summary: string } => Boolean(r.summary))
    .map((r) => ({ id: r.id, summary: r.summary }));

  const links = await extractLinks(newSummary, candidates);
  if (links.length === 0) return;

  await db.insert(dumpLinks).values(
    links.map((l) => ({
      sourceDumpId: newDumpId,
      targetDumpId: l.target_id,
      relationshipLabel: l.label,
      strength: l.strength,
    })),
  );
}

export default router;
