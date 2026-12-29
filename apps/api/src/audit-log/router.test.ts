import assert from "node:assert/strict";
import { mkdtempDisposableSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { openDatabase } from "#db/database.ts";
import { auditLog } from "#db/schemas/audit-log.ts";
import { signInToApi } from "#test-helpers/sign-in-to-api.ts";
import { addUser } from "#users/add-user.ts";

const owner = {
  name: "Owner",
  email: "owner@shop.test",
  password: "correct-password",
  role: "admin",
} as const;

test("the audit log shows 50 entries a page, newest first", async () => {
  using directory = mkdtempDisposableSync(join(tmpdir(), "pos-"));
  const db = openDatabase(join(directory.path, "test.sqlite"));

  // Adding the owner writes entry 1.
  await addUser(db, owner, null);
  const ownerApi = await signInToApi(db, owner);

  function addEntriesUpTo(total: number) {
    const missing = total - db.$count(auditLog).sync();

    for (let added = 0; added < missing; added++) {
      db.insert(auditLog)
        .values({
          module: "user",
          action: "passwordReset",
          details: { id: "ravi-id", name: "Ravi" },
          createdAt: new Date(),
        })
        .run();
    }
  }

  async function readPage(page: number) {
    const { logs, hasNextPage } = await ownerApi.auditLog.list({ page });

    return { newest: logs.at(0)?.id, oldest: logs.at(-1)?.id, hasNextPage };
  }

  assert.deepEqual(await readPage(1), { newest: 1, oldest: 1, hasNextPage: false });

  addEntriesUpTo(50);
  assert.deepEqual(await readPage(1), { newest: 50, oldest: 1, hasNextPage: false });

  addEntriesUpTo(51);
  assert.deepEqual(await readPage(1), { newest: 51, oldest: 2, hasNextPage: true });
  assert.deepEqual(await readPage(2), { newest: 1, oldest: 1, hasNextPage: false });

  addEntriesUpTo(120);
  assert.deepEqual(await readPage(2), { newest: 70, oldest: 21, hasNextPage: true });
  assert.deepEqual(await readPage(3), { newest: 20, oldest: 1, hasNextPage: false });
  assert.deepEqual(await readPage(4), {
    newest: undefined,
    oldest: undefined,
    hasNextPage: false,
  });

  await assert.rejects(ownerApi.auditLog.list({ page: 0 }), { code: "BAD_REQUEST" });
  await assert.rejects(ownerApi.auditLog.list({ page: 1.5 }), { code: "BAD_REQUEST" });

  db.$client.close();
});
