import { drizzle } from "drizzle-orm/node-sqlite";
import { migrate } from "drizzle-orm/node-sqlite/migrator";
import assert from "node:assert/strict";
import { cpSync, mkdtempDisposableSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";

import { user } from "#db/schemas/accounts.ts";
import { auditLog } from "#db/schemas/audit-log.ts";

import { openDatabase } from "./database.ts";

test("migrations create the user table and preserve data on restart", () => {
  using directory = mkdtempDisposableSync(join(tmpdir(), "pos-"));
  const databasePath = join(directory.path, "test.sqlite");
  const createdAt = new Date();

  const db = openDatabase(databasePath);
  db.insert(user)
    .values({
      id: "owner",
      name: "Owner",
      email: "owner@shop.test",
      role: "admin",
      createdAt,
      updatedAt: createdAt,
    })
    .run();
  db.$client.close();

  const reopened = openDatabase(databasePath);
  assert.equal(reopened.select().from(user).get()?.email, "owner@shop.test");
  reopened.$client.close();
});

test("an upgrade from the first audit log keeps its entries", () => {
  using directory = mkdtempDisposableSync(join(tmpdir(), "pos-"));
  const databasePath = join(directory.path, "test.sqlite");
  const firstMigrations = join(directory.path, "migrations");

  for (const name of ["20261228210412_accounts", "20261229192315_audit_log"]) {
    cpSync(join(import.meta.dirname, "migrations", name), join(firstMigrations, name), {
      recursive: true,
    });
  }

  const oldDatabase = new DatabaseSync(databasePath);
  migrate(drizzle({ client: oldDatabase }), { migrationsFolder: firstMigrations });
  oldDatabase.exec(`
    INSERT INTO user (id, name, email, role, created_at, updated_at) VALUES
      ('owner-id', 'Owner', 'owner@shop.test', 'admin', 1000, 1000),
      ('ravi-id', 'Ravi', 'ravi@shop.test', 'employee', 2000, 2000);
    INSERT INTO audit_log (id, created_at, actor_id, record_type, record_id, action, new_values)
      VALUES (5, 2000, 'owner-id', 'user', 'ravi-id', 'added', '{"email":"ravi@shop.test"}');
  `);
  oldDatabase.close();

  const db = openDatabase(databasePath);
  assert.deepEqual(db.select().from(auditLog).all(), [
    {
      id: 5,
      userId: "owner-id",
      userName: "Owner",
      module: "user",
      action: "added",
      details: { id: "ravi-id", name: "Ravi", new: { email: "ravi@shop.test" } },
      createdAt: new Date(2000),
    },
  ]);
  assert.equal(db.select().from(user).all().length, 2);
  assert.throws(() => db.$client.exec("UPDATE audit_log SET details = '{}'"), /cannot be changed/);
  db.$client.close();
});
