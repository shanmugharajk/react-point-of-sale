import { eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { test } from "node:test";

import type { Database } from "#db/database.ts";
import { account, session, user } from "#db/schemas/accounts.ts";
import { auditLog } from "#db/schemas/audit-log.ts";
import { testDatabase } from "#test-helpers/database.ts";
import { alice, bob, owner } from "#test-helpers/people.ts";
import { signInToApi } from "#test-helpers/sign-in.ts";
import { appRouter } from "#trpc/router.ts";

import { addUser } from "./add-user.ts";
import { resetPassword } from "./reset-password.ts";

const newPassword = "bob-new-password";

function findUserId(db: Database, email: string) {
  const savedUser = db.select().from(user).where(eq(user.email, email)).get();
  assert.ok(savedUser);

  return savedUser.id;
}

// Everything a reset can change.
function readResetState(db: Database) {
  return {
    accounts: db.select().from(account).all(),
    sessions: db.select().from(session).all(),
    auditLog: db.select().from(auditLog).all(),
  };
}

test("admin resets an employee's password, which signs the employee out and is logged", async (t) => {
  const db = testDatabase(t);

  await addUser(db, owner, null);
  await addUser(db, bob, null);
  await addUser(db, alice, null);
  const ownerId = findUserId(db, owner.email);
  const bobId = findUserId(db, bob.email);
  const aliceId = findUserId(db, alice.email);
  const ownerApi = await signInToApi(db, owner);
  await signInToApi(db, bob);
  await signInToApi(db, alice);

  await ownerApi.users.resetPassword({ employeeId: bobId, newPassword });

  // Only Bob is signed out.
  const sessions = db.select().from(session).all();
  assert.deepEqual(new Set(sessions.map(({ userId }) => userId)), new Set([ownerId, aliceId]));

  await assert.rejects(signInToApi(db, bob), /Invalid email or password/);
  await signInToApi(db, { ...bob, password: newPassword });

  // Only Bob's password changed.
  await signInToApi(db, owner);
  await signInToApi(db, alice);

  const { logs } = await ownerApi.auditLog.list({ page: 1 });
  const [passwordReset] = logs;
  assert.equal(passwordReset?.userName, "Owner");
  assert.equal(passwordReset?.action, "passwordReset");
  assert.deepEqual(passwordReset?.details, { id: bobId, name: "Bob" });
});

test("when the audit log cannot be written, the password and sessions stay", async (t) => {
  const db = testDatabase(t);

  await addUser(db, bob, null);
  await signInToApi(db, bob);
  const stateBefore = readResetState(db);
  assert.equal(stateBefore.sessions.length, 1);

  const employeeId = findUserId(db, bob.email);
  const nobody = { id: "nobody-has-this-id", name: "Nobody" };
  await assert.rejects(resetPassword(db, { employeeId, newPassword }, nobody));

  assert.deepEqual(readResetState(db), stateBefore);
});

test("a refused password reset changes nothing", async (t) => {
  const db = testDatabase(t);

  await addUser(db, owner, null);
  await addUser(db, bob, null);
  const ownerId = findUserId(db, owner.email);
  const employeeId = findUserId(db, bob.email);
  const ownerApi = await signInToApi(db, owner);
  const bobApi = await signInToApi(db, bob);
  const signedOutApi = appRouter.createCaller({ db, user: null });
  const stateBefore = readResetState(db);

  await assert.rejects(ownerApi.users.resetPassword({ employeeId, newPassword: "short" }), {
    code: "BAD_REQUEST",
  });
  await assert.rejects(ownerApi.users.resetPassword({ employeeId: ownerId, newPassword }), {
    code: "NOT_FOUND",
  });
  await assert.rejects(bobApi.users.resetPassword({ employeeId, newPassword }), {
    code: "FORBIDDEN",
  });
  await assert.rejects(signedOutApi.users.resetPassword({ employeeId, newPassword }), {
    code: "UNAUTHORIZED",
  });

  assert.deepEqual(readResetState(db), stateBefore);
});
