import * as SQLite from "expo-sqlite";
import type { Dump } from "./types";

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

function open(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync("braindump.db").then(async (db) => {
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS dumps_cache (
          id TEXT PRIMARY KEY,
          payload TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
      `);
      return db;
    });
  }
  return dbPromise;
}

export async function cacheDumps(items: Dump[]): Promise<void> {
  const db = await open();
  await db.withTransactionAsync(async () => {
    for (const item of items) {
      await db.runAsync(
        `INSERT OR REPLACE INTO dumps_cache (id, payload, updated_at) VALUES (?, ?, ?)`,
        item.id,
        JSON.stringify(item),
        item.updatedAt,
      );
    }
  });
}

export async function getCachedDumps(limit = 50): Promise<Dump[]> {
  const db = await open();
  const rows = await db.getAllAsync<{ payload: string }>(
    `SELECT payload FROM dumps_cache ORDER BY updated_at DESC LIMIT ?`,
    limit,
  );
  return rows.map((r) => JSON.parse(r.payload) as Dump);
}

export async function deleteCachedDump(id: string): Promise<void> {
  const db = await open();
  await db.runAsync(`DELETE FROM dumps_cache WHERE id = ?`, id);
}

export async function clearCache(): Promise<void> {
  const db = await open();
  await db.execAsync(`DELETE FROM dumps_cache`);
}
