import { Router } from "express";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "../db/client";
import { dumpLinks, dumps } from "../db/schema";
import { deviceAuth } from "../middleware/device";

const router = Router();

router.use(deviceAuth);

/**
 * GET /api/graph — returns nodes + edges for the authenticated user.
 * Node ids are dump ids. Edges are de-duplicated by (source, target).
 */
router.get("/", async (req, res, next) => {
  try {
    const nodes = await db
      .select({
        id: dumps.id,
        title: dumps.title,
        summary: dumps.summary,
        tags: dumps.tags,
        createdAt: dumps.createdAt,
      })
      .from(dumps)
      .where(eq(dumps.userId, req.userId!));

    if (nodes.length === 0) {
      return res.json({ nodes: [], edges: [] });
    }

    const ids = nodes.map((n) => n.id);
    const edgeRows = await db
      .select()
      .from(dumpLinks)
      .where(
        and(
          inArray(dumpLinks.sourceDumpId, ids),
          inArray(dumpLinks.targetDumpId, ids),
        ),
      );

    // Collapse undirected duplicates.
    const seen = new Set<string>();
    const edges: typeof edgeRows = [];
    for (const e of edgeRows) {
      const key = [e.sourceDumpId, e.targetDumpId].sort().join("→");
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push(e);
    }

    res.json({
      nodes: nodes.map((n) => ({
        id: n.id,
        title: n.title,
        summary: n.summary,
        tags: n.tags,
        createdAt: n.createdAt,
      })),
      edges: edges.map((e) => ({
        source: e.sourceDumpId,
        target: e.targetDumpId,
        label: e.relationshipLabel,
        strength: e.strength,
      })),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
