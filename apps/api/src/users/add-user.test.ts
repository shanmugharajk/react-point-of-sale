import { eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { test } from "node:test";

import { account, user } from "#db/schemas/accounts.ts";
import { auditLog } from "#db/schemas/audit-log.ts";
import { testDatabase } from "#test-helpers/database.ts";
import { alice, bob, owner } from "#test-helpers/people.ts";
import { signInToApi } from "#test-helpers/sign-in.ts";
import { appRouter } from "#trpc/router.ts";

import { addUser } from "./add-user.ts";

test("admin adds an employee, who can sign in, and the audit log shows it", async (t) => {
  const db = testDatabase(t);

  await addUser(db, owner, null);
  const ownerApi = await signInToApi(db, owner);
  await ownerApi.users.addEmployee({ ...bob, name: "  Bob  ", email: "Bob@Shop.test" });

  const savedBob = db.select().from(user).where(eq(user.email, bob.email)).get();
  assert.ok(savedBob);
  assert.equal(savedBob.name, "Bob");
  assert.equal(savedBob.role, "employee");
  await signInToApi(db, bob);

  const { logs } = await ownerApi.auditLog.list({ page: 1 });
  const [bobAdded, ownerAdded] = logs;
  assert.equal(bobAdded?.userName, "Owner");
  assert.equal(bobAdded?.module, "user");
  assert.equal(bobAdded?.action, "added");
  // The log holds JSON, so its dates are text.
  assert.deepEqual(bobAdded?.details, {
    id: savedBob.id,
    name: "Bob",
    new: JSON.parse(JSON.stringify(savedBob)),
  });
  assert.ok(!JSON.stringify(logs).includes("password"));
  assert.equal(ownerAdded?.userName, null);
});

test("when the audit log cannot be written, nobody is added", async (t) => {
  const db = testDatabase(t);

  await assert.rejects(addUser(db, owner, { id: "nobody-has-this-id", name: "Nobody" }));

  assert.equal(db.select().from(user).all().length, 0);
  assert.equal(db.select().from(account).all().length, 0);
});

test("audit log entries cannot be changed or deleted", async (t) => {
  const db = testDatabase(t);

  await addUser(db, owner, null);

  assert.throws(() => db.$client.exec("UPDATE audit_log SET details = '{}'"), /cannot be changed/);
  assert.throws(() => db.$client.exec("DELETE FROM audit_log"), /cannot be deleted/);
  assert.equal(db.select().from(auditLog).all().length, 1);
});

test("only admin can add an employee or read the audit log", async (t) => {
  const db = testDatabase(t);

  await addUser(db, owner, null);
  await addUser(db, bob, null);
  const bobApi = await signInToApi(db, bob);
  const signedOutApi = appRouter.createCaller({ db, user: null });

  await assert.rejects(bobApi.users.addEmployee(alice), { code: "FORBIDDEN" });
  await assert.rejects(bobApi.auditLog.list({ page: 1 }), { code: "FORBIDDEN" });
  await assert.rejects(signedOutApi.users.addEmployee(alice), { code: "UNAUTHORIZED" });
  await assert.rejects(signedOutApi.auditLog.list({ page: 1 }), { code: "UNAUTHORIZED" });
  assert.equal(db.select().from(user).all().length, 2);
});

test("a blank name, wrong email, wrong password length or used email adds nobody", async (t) => {
  const db = testDatabase(t);

  await addUser(db, owner, null);
  const ownerApi = await signInToApi(db, owner);

  await assert.rejects(ownerApi.users.addEmployee({ ...bob, name: "   " }), /Enter a name/);
  await assert.rejects(ownerApi.users.addEmployee({ ...bob, email: "bob" }), /full email/);
  await assert.rejects(ownerApi.users.addEmployee({ ...bob, password: "short" }), /at least 8/);
  await assert.rejects(
    ownerApi.users.addEmployee({ ...bob, password: "x".repeat(129) }),
    /at most 128/,
  );
  await assert.rejects(ownerApi.users.addEmployee({ ...bob, email: "OWNER@shop.test" }), {
    code: "CONFLICT",
    message: "Someone already uses this email.",
  });
  assert.equal(db.select().from(user).all().length, 1);
  assert.equal(db.select().from(auditLog).all().length, 1);
});

test("someone with the longest allowed password can sign in", async (t) => {
  const db = testDatabase(t);
  const longPassword = "x".repeat(128);

  await addUser(db, owner, null);
  const ownerApi = await signInToApi(db, owner);
  await ownerApi.users.addEmployee({ ...bob, password: longPassword });

  await signInToApi(db, { ...bob, password: longPassword });
});
