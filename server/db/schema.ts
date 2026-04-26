import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  doublePrecision,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const users = pgTable("users", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  deviceId: text("device_id").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const dumps = pgTable(
  "dumps",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title"),
    rawTranscript: text("raw_transcript").notNull(),
    summary: text("summary"),
    tags: text("tags")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    audioUrl: text("audio_url"),
    durationSeconds: integer("duration_seconds"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    userIdx: index("idx_dumps_user_id").on(table.userId),
    createdIdx: index("idx_dumps_created_at").on(table.createdAt.desc()),
  }),
);

export const dumpLinks = pgTable(
  "dump_links",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    sourceDumpId: uuid("source_dump_id")
      .notNull()
      .references(() => dumps.id, { onDelete: "cascade" }),
    targetDumpId: uuid("target_dump_id")
      .notNull()
      .references(() => dumps.id, { onDelete: "cascade" }),
    relationshipLabel: text("relationship_label"),
    strength: doublePrecision("strength").default(1.0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    sourceIdx: index("idx_dump_links_source").on(table.sourceDumpId),
  }),
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Dump = typeof dumps.$inferSelect;
export type NewDump = typeof dumps.$inferInsert;
export type DumpLink = typeof dumpLinks.$inferSelect;
export type NewDumpLink = typeof dumpLinks.$inferInsert;
