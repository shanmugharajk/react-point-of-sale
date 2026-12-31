import { eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { test } from "node:test";

import type { Database } from "#db/database.ts";
import { user } from "#db/schemas/accounts.ts";
import { auditLog } from "#db/schemas/audit-log.ts";
import { testDatabase } from "#test-helpers/database.ts";
import { owner, ravi } from "#test-helpers/people.ts";
import { signInToApi } from "#test-helpers/sign-in.ts";
import { appRouter } from "#trpc/router.ts";

import { addUser } from "./add-user.ts";
import { editUser } from "./edit-user.ts";

function findUser(db: Database, email: string) {
  const found = db.select().from(user).where(eq(user.email, email)).get();
  assert.ok(found);

  return found;
}

test("admin edits a name and email, and the audit log shows the old and new record", async (t) => {
  const db = testDatabase(t);

  await addUser(db, owner, null);
  await addUser(db, ravi, null);
  const ownerApi = await signInToApi(db, owner);
  const oldRavi = findUser(db, ravi.email);

  await ownerApi.users.edit({
    userId: oldRavi.id,
    name: " Ravi Kumar ",
    email: "Ravi.Kumar@Shop.test",
  });

  const newRavi = findUser(db, "ravi.kumar@shop.test");
  assert.deepEqual(newRavi, {
    ...oldRavi,
    name: "Ravi Kumar",
    email: "ravi.kumar@shop.test",
    updatedAt: newRavi.updatedAt,
  });

  // Ravi signs in with the new email and the same password.
  await signInToApi(db, { ...ravi, email: newRavi.email });
  await assert.rejects(signInToApi(db, ravi), /Invalid email or password/);

  const { logs } = await ownerApi.auditLog.list({ page: 1 });
  const [raviEdited] = logs;
  assert.equal(raviEdited?.userName, "Owner");
  assert.equal(raviEdited?.action, "edited");
  // The log holds JSON, so its dates are text.
  assert.deepEqual(raviEdited?.details, {
    id: oldRavi.id,
    name: "Ravi Kumar",
    old: JSON.parse(JSON.stringify(oldRavi)),
    new: JSON.parse(JSON.stringify(newRavi)),
  });
});

test("admin can edit their own name and stays signed in", async (t) => {
  const db = testDatabase(t);

  await addUser(db, owner, null);
  const ownerApi = await signInToApi(db, owner);
  const { id, email } = findUser(db, owner.email);

  await ownerApi.users.edit({ userId: id, name: "Mani", email });

  const [mani] = await ownerApi.users.list();
  assert.equal(mani?.name, "Mani");
});

test("saving without a change logs nothing", async (t) => {
  const db = testDatabase(t);

  await addUser(db, owner, null);
  const ownerApi = await signInToApi(db, owner);
  const savedOwner = findUser(db, owner.email);

  await ownerApi.users.edit({ userId: savedOwner.id, name: owner.name, email: owner.email });

  assert.deepEqual(findUser(db, owner.email), savedOwner);
  assert.equal(db.$count(auditLog).sync(), 1);
});

test("a refused edit changes nothing", async (t) => {
  const db = testDatabase(t);

  await addUser(db, owner, null);
  await addUser(db, ravi, null);
  const ownerApi = await signInToApi(db, owner);
  const raviApi = await signInToApi(db, ravi);
  const signedOutApi = appRouter.createCaller({ db, user: null });
  const usersBefore = db.select().from(user).all();

  const edit = { userId: findUser(db, ravi.email).id, name: "Ravi Kumar", email: ravi.email };

  await assert.rejects(raviApi.users.edit(edit), { code: "FORBIDDEN" });
  await assert.rejects(signedOutApi.users.edit(edit), { code: "UNAUTHORIZED" });
  await assert.rejects(ownerApi.users.edit({ ...edit, name: "  " }), /Enter a name/);
  await assert.rejects(ownerApi.users.edit({ ...edit, email: "ravi" }), /full email/);
  await assert.rejects(ownerApi.users.edit({ ...edit, userId: "nobody-has-this-id" }), {
    code: "NOT_FOUND",
    message: "User not found.",
  });
  await assert.rejects(ownerApi.users.edit({ ...edit, email: "OWNER@shop.test" }), {
    code: "CONFLICT",
    message: "Someone already uses this email.",
  });

  // The log entry can't be saved, so the edit isn't either.
  assert.throws(() => editUser(db, edit, { id: "nobody-has-this-id", name: "Nobody" }));

  assert.deepEqual(db.select().from(user).all(), usersBefore);
  assert.equal(db.$count(auditLog).sync(), 2);
});
