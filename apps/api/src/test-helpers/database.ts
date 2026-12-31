import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { TestContext } from "node:test";

import { openDatabase } from "#db/database.ts";

// An empty database for one test. It's closed and deleted when the test ends, even if it fails.
export function testDatabase(t: TestContext) {
  const directory = mkdtempSync(join(tmpdir(), "pos-"));
  const db = openDatabase(join(directory, "test.sqlite"));

  t.after(() => {
    db.$client.close();
    rmSync(directory, { recursive: true });
  });

  return db;
}
