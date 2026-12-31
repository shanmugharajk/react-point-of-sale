import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

import { user } from "./accounts.ts";

const modules = ["user"] as const;
const actions = ["added", "edited", "passwordReset"] as const;

// The record that changed. A new record is saved in `new`. An edit saves the full record in both.
// Never put a password in here.
export type AuditDetails = {
  id: string;
  name: string;
  old?: Record<string, unknown>;
  new?: Record<string, unknown>;
};

// One row for each thing a person does, saved in the same transaction as the change.
// Triggers in the migration refuse edits and deletes.
export const auditLog = sqliteTable("audit_log", {
  id: integer("id").primaryKey({ autoIncrement: true }),

  // Who did it. Empty when the setup command did, because nobody is signed in.
  userId: text("user_id").references(() => user.id),

  // Their name at the time, so a later rename doesn't change old entries.
  userName: text("user_name"),

  module: text("module", { enum: modules }).notNull(),
  action: text("action", { enum: actions }).notNull(),
  details: text("details", { mode: "json" }).$type<AuditDetails>().notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
});
