import { eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { test } from "node:test";

import { user } from "#db/schemas/accounts.ts";
import { auditLog } from "#db/schemas/audit-log.ts";
import { testDatabase } from "#test-helpers/database.ts";
import { owner, ravi } from "#test-helpers/people.ts";
import { signInToApi } from "#test-helpers/sign-in.ts";
import { addUser } from "#users/add-user.ts";

test("the audit log shows 50 entries a page, newest first", async (t) => {
  const db = testDatabase(t);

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
});

test("renaming someone doesn't change their old entries", async (t) => {
  const db = testDatabase(t);

  await addUser(db, owner, null);
  const ownerApi = await signInToApi(db, owner);
  await ownerApi.users.addEmployee(ravi);
  db.update(user).set({ name: "Mani" }).where(eq(user.email, owner.email)).run();

  const { logs } = await ownerApi.auditLog.list({ page: 1 });
  assert.equal(logs[0]?.userName, "Owner");
});
