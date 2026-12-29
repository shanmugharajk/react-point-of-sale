import { eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { mkdtempDisposableSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { openDatabase } from "#db/database.ts";
import { account, user } from "#db/schemas/accounts.ts";
import { auditLog } from "#db/schemas/audit-log.ts";
import { signInToApi } from "#test-helpers/sign-in-to-api.ts";
import { appRouter } from "#trpc/router.ts";

import { addUser } from "./add-user.ts";

const owner = {
  name: "Owner",
  email: "owner@shop.test",
  password: "correct-password",
  role: "admin",
} as const;
const ravi = { name: "Ravi", email: "ravi@shop.test", password: "ravi-password" };
const meena = { name: "Meena", email: "meena@shop.test", password: "meena-password" };

test("admin adds an employee, who can sign in, and the audit log shows it", async () => {
  using directory = mkdtempDisposableSync(join(tmpdir(), "pos-"));
  const db = openDatabase(join(directory.path, "test.sqlite"));

  await addUser(db, owner, null);
  const ownerApi = await signInToApi(db, owner);
  await ownerApi.users.addEmployee({ ...ravi, name: "  Ravi  ", email: "Ravi@Shop.test" });

  const savedRavi = db.select().from(user).where(eq(user.email, ravi.email)).get();
  assert.equal(savedRavi?.name, "Ravi");
  assert.equal(savedRavi?.role, "employee");
  await signInToApi(db, ravi);

  const { logs } = await ownerApi.auditLog.list({ page: 1 });
  const [raviAdded, ownerAdded] = logs;
  assert.equal(raviAdded?.userName, "Owner");
  assert.equal(raviAdded?.module, "user");
  assert.equal(raviAdded?.action, "added");
  assert.equal(raviAdded?.details.name, "Ravi");
  assert.equal(raviAdded?.details.new?.email, ravi.email);
  assert.equal(raviAdded?.details.new?.role, "employee");
  assert.ok(!JSON.stringify(logs).includes("password"));
  assert.equal(ownerAdded?.userName, null);

  db.$client.close();
});

test("when the audit log cannot be written, nobody is added", async () => {
  using directory = mkdtempDisposableSync(join(tmpdir(), "pos-"));
  const db = openDatabase(join(directory.path, "test.sqlite"));

  await assert.rejects(addUser(db, owner, "nobody-has-this-id"));

  assert.equal(db.select().from(user).all().length, 0);
  assert.equal(db.select().from(account).all().length, 0);

  db.$client.close();
});

test("audit log entries cannot be changed or deleted", async () => {
  using directory = mkdtempDisposableSync(join(tmpdir(), "pos-"));
  const db = openDatabase(join(directory.path, "test.sqlite"));

  await addUser(db, owner, null);

  assert.throws(() => db.$client.exec("UPDATE audit_log SET details = '{}'"), /cannot be changed/);
  assert.throws(() => db.$client.exec("DELETE FROM audit_log"), /cannot be deleted/);
  assert.equal(db.select().from(auditLog).all().length, 1);

  db.$client.close();
});

test("only admin can add an employee or read the audit log", async () => {
  using directory = mkdtempDisposableSync(join(tmpdir(), "pos-"));
  const db = openDatabase(join(directory.path, "test.sqlite"));

  await addUser(db, owner, null);
  await addUser(db, { ...ravi, role: "employee" }, null);
  const raviApi = await signInToApi(db, ravi);
  const signedOutApi = appRouter.createCaller({ db, user: null });

  await assert.rejects(raviApi.users.addEmployee(meena), { code: "FORBIDDEN" });
  await assert.rejects(raviApi.auditLog.list({ page: 1 }), { code: "FORBIDDEN" });
  await assert.rejects(signedOutApi.users.addEmployee(meena), { code: "UNAUTHORIZED" });
  await assert.rejects(signedOutApi.auditLog.list({ page: 1 }), { code: "UNAUTHORIZED" });
  assert.equal(db.select().from(user).all().length, 2);

  db.$client.close();
});

test("a blank name, short password or used email adds nobody", async () => {
  using directory = mkdtempDisposableSync(join(tmpdir(), "pos-"));
  const db = openDatabase(join(directory.path, "test.sqlite"));

  await addUser(db, owner, null);
  const ownerApi = await signInToApi(db, owner);

  await assert.rejects(ownerApi.users.addEmployee({ ...ravi, name: "   " }), /Enter a name/);
  await assert.rejects(ownerApi.users.addEmployee({ ...ravi, password: "short" }), /at least 8/);
  await assert.rejects(ownerApi.users.addEmployee({ ...ravi, email: "OWNER@shop.test" }), {
    code: "CONFLICT",
  });
  assert.equal(db.select().from(user).all().length, 1);
  assert.equal(db.select().from(auditLog).all().length, 1);

  db.$client.close();
});
