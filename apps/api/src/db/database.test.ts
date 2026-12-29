import assert from "node:assert/strict";
import { mkdtempDisposableSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { user } from "#db/schemas/accounts.ts";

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
