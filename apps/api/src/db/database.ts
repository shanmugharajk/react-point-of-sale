import { drizzle } from "drizzle-orm/node-sqlite";
import { migrate } from "drizzle-orm/node-sqlite/migrator";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";

export function openDatabase(databasePath = process.env.DATABASE_PATH ?? "data/pos.sqlite") {
  mkdirSync(dirname(databasePath), { recursive: true });

  const sqlite = new DatabaseSync(databasePath, { enableForeignKeyConstraints: true });
  sqlite.exec("PRAGMA journal_mode = WAL");

  const db = drizzle({ client: sqlite });
  migrate(db, { migrationsFolder: join(import.meta.dirname, "migrations") });

  return db;
}
