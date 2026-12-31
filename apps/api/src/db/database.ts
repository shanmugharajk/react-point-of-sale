import { drizzle } from "drizzle-orm/node-sqlite";
import { migrate } from "drizzle-orm/node-sqlite/migrator";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";

import { env } from "#env.ts";

export function openDatabase(databasePath = env.DATABASE_PATH) {
  mkdirSync(dirname(databasePath), { recursive: true });

  const sqlite = new DatabaseSync(databasePath, {
    enableForeignKeyConstraints: true,
    // If another program is writing, like create-admin, wait up to 5 seconds instead of failing.
    timeout: 5000,
  });
  sqlite.exec("PRAGMA journal_mode = WAL");

  const db = drizzle({ client: sqlite });
  migrate(db, { migrationsFolder: join(import.meta.dirname, "migrations") });

  return db;
}

export type Database = ReturnType<typeof openDatabase>;
