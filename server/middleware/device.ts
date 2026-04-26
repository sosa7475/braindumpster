import type { Request, Response, NextFunction } from "express";
import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { users } from "../db/schema";

declare global {
  namespace Express {
    interface Request {
      userId?: string;
      deviceId?: string;
    }
  }
}

/**
 * Reads X-Device-ID and upserts a user row for it.
 * Sets req.userId / req.deviceId for downstream handlers.
 */
export async function deviceAuth(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const deviceId = req.header("X-Device-ID");
  if (!deviceId) {
    return res.status(400).json({ error: "X-Device-ID header required" });
  }

  try {
    const existing = await db
      .select()
      .from(users)
      .where(eq(users.deviceId, deviceId))
      .limit(1);

    let user = existing[0];
    if (!user) {
      const inserted = await db
        .insert(users)
        .values({ deviceId })
        .returning();
      user = inserted[0];
    }

    req.userId = user.id;
    req.deviceId = deviceId;
    next();
  } catch (err) {
    next(err);
  }
}
