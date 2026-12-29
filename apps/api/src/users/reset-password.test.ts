import { eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { mkdtempDisposableSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { openDatabase } from "#db/database.ts";
import type { Database } from "#db/database.ts";
import { account, session, user } from "#db/schemas/accounts.ts";
import { auditLog } from "#db/schemas/audit-log.ts";
import { signInToApi } from "#test-helpers/sign-in-to-api.ts";
import { appRouter } from "#trpc/router.ts";

import { addUser } from "./add-user.ts";
import { resetPassword } from "./reset-password.ts";

const owner = {
  name: "Owner",
  email: "owner@shop.test",
  password: "correct-password",
  role: "admin",
} as const;
const ravi = {
  name: "Ravi",
  email: "ravi@shop.test",
  password: "ravi-password",
  role: "employee",
} as const;
const newPassword = "ravi-new-password";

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

test("admin resets an employee's password, which signs the employee out and is logged", async () => {
  using directory = mkdtempDisposableSync(join(tmpdir(), "pos-"));
  const db = openDatabase(join(directory.path, "test.sqlite"));

  await addUser(db, owner, null);
  await addUser(db, ravi, null);
  const ownerId = findUserId(db, owner.email);
  const raviId = findUserId(db, ravi.email);
  const ownerApi = await signInToApi(db, owner);
  await signInToApi(db, ravi);

  await ownerApi.users.resetPassword({ employeeId: raviId, newPassword });

  const signedInUserIds = db.select({ userId: session.userId }).from(session).all();
  assert.deepEqual(signedInUserIds, [{ userId: ownerId }]);

  await assert.rejects(signInToApi(db, ravi), /Invalid email or password/);
  await signInToApi(db, { ...ravi, password: newPassword });

  // Only the employee's password changed.
  await signInToApi(db, owner);

  const { logs } = await ownerApi.auditLog.list({ page: 1 });
  const [passwordReset] = logs;
  assert.equal(passwordReset?.userName, "Owner");
  assert.equal(passwordReset?.action, "passwordReset");
  assert.deepEqual(passwordReset?.details, { id: raviId, name: "Ravi" });

  db.$client.close();
});

test("when the audit log cannot be written, the password and sessions stay", async () => {
  using directory = mkdtempDisposableSync(join(tmpdir(), "pos-"));
  const db = openDatabase(join(directory.path, "test.sqlite"));

  await addUser(db, ravi, null);
  await signInToApi(db, ravi);
  const stateBefore = readResetState(db);
  assert.equal(stateBefore.sessions.length, 1);

  const employeeId = findUserId(db, ravi.email);
  await assert.rejects(resetPassword(db, { employeeId, newPassword }, "nobody-has-this-id"));

  assert.deepEqual(readResetState(db), stateBefore);

  db.$client.close();
});

test("a refused password reset changes nothing", async () => {
  using directory = mkdtempDisposableSync(join(tmpdir(), "pos-"));
  const db = openDatabase(join(directory.path, "test.sqlite"));

  await addUser(db, owner, null);
  await addUser(db, ravi, null);
  const ownerId = findUserId(db, owner.email);
  const employeeId = findUserId(db, ravi.email);
  const ownerApi = await signInToApi(db, owner);
  const raviApi = await signInToApi(db, ravi);
  const signedOutApi = appRouter.createCaller({ db, user: null });
  const stateBefore = readResetState(db);

  await assert.rejects(ownerApi.users.resetPassword({ employeeId, newPassword: "short" }), {
    code: "BAD_REQUEST",
  });
  await assert.rejects(ownerApi.users.resetPassword({ employeeId: ownerId, newPassword }), {
    code: "NOT_FOUND",
  });
  await assert.rejects(raviApi.users.resetPassword({ employeeId, newPassword }), {
    code: "FORBIDDEN",
  });
  await assert.rejects(signedOutApi.users.resetPassword({ employeeId, newPassword }), {
    code: "UNAUTHORIZED",
  });

  assert.deepEqual(readResetState(db), stateBefore);

  db.$client.close();
});
