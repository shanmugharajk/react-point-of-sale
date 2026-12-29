import { eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { mkdtempDisposableSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { createAuth } from "#auth/better-auth.ts";
import { openDatabase } from "#db/database.ts";
import type { Database } from "#db/database.ts";
import { account, user } from "#db/schemas/accounts.ts";
import { auditLog } from "#db/schemas/audit-log.ts";
import { appRouter } from "#trpc/router.ts";
import { createContext } from "#trpc/trpc.ts";

import { addUser } from "./add-user.ts";

const owner = {
  name: "Owner",
  email: "owner@shop.test",
  password: "correct-password",
  role: "admin",
} as const;
const ravi = { name: "Ravi", email: "ravi@shop.test", password: "ravi-password" };
const meena = { name: "Meena", email: "meena@shop.test", password: "meena-password" };

// Calls the API the way the browser does, with the cookie from signing in.
async function signInToApi(db: Database, person: { email: string; password: string }) {
  const auth = createAuth(db);
  const { headers } = await auth.api.signInEmail({
    body: { email: person.email, password: person.password },
    returnHeaders: true,
  });
  const [sessionCookie] = headers.getSetCookie();
  assert.ok(sessionCookie);

  const context = await createContext(db, auth, new Headers({ cookie: sessionCookie }));

  return appRouter.createCaller(context);
}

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

  const [raviAdded, ownerAdded] = await ownerApi.auditLog.list();
  assert.equal(raviAdded?.actorName, "Owner");
  assert.equal(raviAdded?.recordType, "user");
  assert.equal(raviAdded?.action, "added");
  assert.deepEqual(raviAdded?.newValues, { name: "Ravi", email: ravi.email, role: "employee" });
  assert.equal(ownerAdded?.actorName, null);
  assert.equal(ownerAdded?.newValues?.role, "admin");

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

  assert.throws(() => db.$client.exec("UPDATE audit_log SET reason = 'x'"), /cannot be changed/);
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
  await assert.rejects(raviApi.auditLog.list(), { code: "FORBIDDEN" });
  await assert.rejects(signedOutApi.users.addEmployee(meena), { code: "UNAUTHORIZED" });
  await assert.rejects(signedOutApi.auditLog.list(), { code: "UNAUTHORIZED" });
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
