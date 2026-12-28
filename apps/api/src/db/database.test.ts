import assert from "node:assert/strict";
import { mkdtempDisposableSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { testStock } from "#schemas";

import { openDatabase } from "./database.ts";

test("migrations create the stock table and preserve data on restart", () => {
  using directory = mkdtempDisposableSync(join(tmpdir(), "pos-"));
  const databasePath = join(directory.path, "test.sqlite");
  const stock = { id: "notebook", units: 3 };

  const db = openDatabase(databasePath);
  db.insert(testStock).values(stock).run();
  db.$client.close();

  const reopened = openDatabase(databasePath);
  assert.deepEqual(reopened.select().from(testStock).all(), [stock]);
  reopened.$client.close();
});
