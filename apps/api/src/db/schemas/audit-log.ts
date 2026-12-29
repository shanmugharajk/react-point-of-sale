import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

import { user } from "./accounts.ts";

const recordTypes = ["user"] as const;
const actions = ["added"] as const;

// One line per business change, saved in the same transaction as the change.
// Triggers in the migration refuse edits and deletes.
export const auditLog = sqliteTable("audit_log", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),

  // Empty when the setup command made the change, because nobody is signed in.
  actorId: text("actor_id").references(() => user.id),

  recordType: text("record_type", { enum: recordTypes }).notNull(),
  recordId: text("record_id").notNull(),
  action: text("action", { enum: actions }).notNull(),

  oldValues: text("old_values", { mode: "json" }).$type<Record<string, string>>(),
  newValues: text("new_values", { mode: "json" }).$type<Record<string, string>>(),
  reason: text("reason"),
});
