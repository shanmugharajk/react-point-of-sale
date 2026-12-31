import { eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { test } from "node:test";

import { account, user } from "#db/schemas/accounts.ts";
import { auditLog } from "#db/schemas/audit-log.ts";
import { testDatabase } from "#test-helpers/database.ts";
import { meena, owner, ravi } from "#test-helpers/people.ts";
import { signInToApi } from "#test-helpers/sign-in.ts";
import { appRouter } from "#trpc/router.ts";

import { addUser } from "./add-user.ts";

test("admin adds an employee, who can sign in, and the audit log shows it", async (t) => {
  const db = testDatabase(t);

  await addUser(db, owner, null);
  const ownerApi = await signInToApi(db, owner);
  await ownerApi.users.addEmployee({ ...ravi, name: "  Ravi  ", email: "Ravi@Shop.test" });

  const savedRavi = db.select().from(user).where(eq(user.email, ravi.email)).get();
  assert.ok(savedRavi);
  assert.equal(savedRavi.name, "Ravi");
  assert.equal(savedRavi.role, "employee");
  await signInToApi(db, ravi);

  const { logs } = await ownerApi.auditLog.list({ page: 1 });
  const [raviAdded, ownerAdded] = logs;
  assert.equal(raviAdded?.userName, "Owner");
  assert.equal(raviAdded?.module, "user");
  assert.equal(raviAdded?.action, "added");
  // The log holds JSON, so its dates are text.
  assert.deepEqual(raviAdded?.details, {
    id: savedRavi.id,
    name: "Ravi",
    new: JSON.parse(JSON.stringify(savedRavi)),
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
  await addUser(db, ravi, null);
  const raviApi = await signInToApi(db, ravi);
  const signedOutApi = appRouter.createCaller({ db, user: null });

  await assert.rejects(raviApi.users.addEmployee(meena), { code: "FORBIDDEN" });
  await assert.rejects(raviApi.auditLog.list({ page: 1 }), { code: "FORBIDDEN" });
  await assert.rejects(signedOutApi.users.addEmployee(meena), { code: "UNAUTHORIZED" });
  await assert.rejects(signedOutApi.auditLog.list({ page: 1 }), { code: "UNAUTHORIZED" });
  assert.equal(db.select().from(user).all().length, 2);
});

test("a blank name, wrong email, wrong password length or used email adds nobody", async (t) => {
  const db = testDatabase(t);

  await addUser(db, owner, null);
  const ownerApi = await signInToApi(db, owner);

  await assert.rejects(ownerApi.users.addEmployee({ ...ravi, name: "   " }), /Enter a name/);
  await assert.rejects(ownerApi.users.addEmployee({ ...ravi, email: "ravi" }), /full email/);
  await assert.rejects(ownerApi.users.addEmployee({ ...ravi, password: "short" }), /at least 8/);
  await assert.rejects(
    ownerApi.users.addEmployee({ ...ravi, password: "x".repeat(129) }),
    /at most 128/,
  );
  await assert.rejects(ownerApi.users.addEmployee({ ...ravi, email: "OWNER@shop.test" }), {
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
  await ownerApi.users.addEmployee({ ...ravi, password: longPassword });

  await signInToApi(db, { ...ravi, password: longPassword });
});
