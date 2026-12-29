import { eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { mkdtempDisposableSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { openDatabase } from "#db/index.ts";
import { account, session, user } from "#db/schemas/index.ts";

import { createAdmin } from "./auth.ts";
import { createAuth } from "./better-auth.ts";

const owner = { name: "Owner", email: "owner@shop.test", password: "correct-password" };
const ravi = { name: "Ravi", email: "ravi@shop.test", password: "ravi-password" };

function postRequest(path: string, body: object, cookie = "") {
  return new Request(`http://localhost:5173/api/auth${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "http://localhost:5173", cookie },
    body: JSON.stringify(body),
  });
}

function listUsersRequest(cookie = "") {
  return new Request("http://localhost:5173/api/auth/admin/list-users", { headers: { cookie } });
}

async function signIn(auth: ReturnType<typeof createAuth>, person: typeof owner) {
  const { headers } = await auth.api.signInEmail({
    body: { email: person.email, password: person.password },
    returnHeaders: true,
  });
  const [sessionCookie] = headers.getSetCookie();
  assert.ok(sessionCookie);

  return sessionCookie;
}

test("a new admin can sign in and the password is stored hashed", async () => {
  using directory = mkdtempDisposableSync(join(tmpdir(), "pos-"));
  const db = openDatabase(join(directory.path, "test.sqlite"));
  const auth = createAuth(db);

  await createAdmin(auth, owner);
  await auth.api.signInEmail({ body: { email: owner.email, password: owner.password } });

  assert.equal(db.select().from(user).get()?.role, "admin");

  const storedPassword = db.select().from(account).get()?.password;
  assert.ok(storedPassword);
  assert.ok(!storedPassword.includes(owner.password));

  db.$client.close();
});

test("a used email or a short password creates nobody", async () => {
  using directory = mkdtempDisposableSync(join(tmpdir(), "pos-"));
  const db = openDatabase(join(directory.path, "test.sqlite"));
  const auth = createAuth(db);

  await createAdmin(auth, owner);

  await assert.rejects(createAdmin(auth, owner), /already exists/);
  await assert.rejects(
    createAdmin(auth, { ...owner, email: "second@shop.test", password: "short" }),
    /at least 8 characters/,
  );
  assert.equal(db.select().from(user).all().length, 1);

  db.$client.close();
});

test("a name is trimmed and cannot be blank", async () => {
  using directory = mkdtempDisposableSync(join(tmpdir(), "pos-"));
  const db = openDatabase(join(directory.path, "test.sqlite"));
  const auth = createAuth(db);

  await assert.rejects(createAdmin(auth, { ...owner, name: "" }), /Name is required/);
  await assert.rejects(createAdmin(auth, { ...owner, name: "   " }), /Name is required/);
  assert.equal(db.select().from(user).all().length, 0);

  await createAdmin(auth, { ...owner, name: "  Owner  " });
  assert.equal(db.select().from(user).get()?.name, "Owner");

  db.$client.close();
});

test("the right password starts a session", async () => {
  using directory = mkdtempDisposableSync(join(tmpdir(), "pos-"));
  const db = openDatabase(join(directory.path, "test.sqlite"));
  const auth = createAuth(db);

  await createAdmin(auth, owner);

  const response = await auth.handler(
    postRequest("/sign-in/email", { email: owner.email, password: owner.password }),
  );
  assert.equal(response.status, 200);

  const [sessionCookie] = response.headers.getSetCookie();
  assert.ok(sessionCookie);

  const signedIn = await auth.api.getSession({ headers: new Headers({ cookie: sessionCookie }) });
  assert.equal(signedIn?.user.email, owner.email);

  db.$client.close();
});

test("a wrong password starts no session", async () => {
  using directory = mkdtempDisposableSync(join(tmpdir(), "pos-"));
  const db = openDatabase(join(directory.path, "test.sqlite"));
  const auth = createAuth(db);

  await createAdmin(auth, owner);

  const response = await auth.handler(
    postRequest("/sign-in/email", { email: owner.email, password: "wrong-password" }),
  );
  assert.equal(response.status, 401);
  assert.equal(response.headers.getSetCookie().length, 0);
  assert.equal(db.select().from(session).all().length, 0);

  db.$client.close();
});

test("public signup is refused", async () => {
  using directory = mkdtempDisposableSync(join(tmpdir(), "pos-"));
  const db = openDatabase(join(directory.path, "test.sqlite"));
  const auth = createAuth(db);

  const signUp = await auth.handler(postRequest("/sign-up/email", owner));
  assert.equal(signUp.status, 400);
  assert.equal(db.select().from(user).all().length, 0);

  db.$client.close();
});

test("admin adds an employee, who can sign in", async () => {
  using directory = mkdtempDisposableSync(join(tmpdir(), "pos-"));
  const db = openDatabase(join(directory.path, "test.sqlite"));
  const auth = createAuth(db);

  await createAdmin(auth, owner);
  const ownerCookie = await signIn(auth, owner);

  const added = await auth.handler(
    postRequest("/admin/create-user", { ...ravi, name: "  Ravi  " }, ownerCookie),
  );
  assert.equal(added.status, 200);

  const savedRavi = db.select().from(user).where(eq(user.email, ravi.email)).get();
  assert.equal(savedRavi?.name, "Ravi");
  assert.equal(savedRavi?.role, "employee");

  await signIn(auth, ravi);

  db.$client.close();
});

test("only admin can list users or add an employee", async () => {
  using directory = mkdtempDisposableSync(join(tmpdir(), "pos-"));
  const db = openDatabase(join(directory.path, "test.sqlite"));
  const auth = createAuth(db);

  await createAdmin(auth, owner);
  await auth.api.createUser({ body: ravi });
  const ownerCookie = await signIn(auth, owner);
  const raviCookie = await signIn(auth, ravi);
  const meena = { name: "Meena", email: "meena@shop.test", password: "meena-password" };

  assert.equal((await auth.handler(listUsersRequest(ownerCookie))).status, 200);
  assert.equal((await auth.handler(listUsersRequest(raviCookie))).status, 403);
  assert.equal((await auth.handler(listUsersRequest())).status, 401);

  const addAsRavi = await auth.handler(postRequest("/admin/create-user", meena, raviCookie));
  assert.equal(addAsRavi.status, 403);

  const addSignedOut = await auth.handler(postRequest("/admin/create-user", meena));
  assert.equal(addSignedOut.status, 401);

  assert.equal(db.select().from(user).all().length, 2);

  db.$client.close();
});

test("a blank name, short password or used email adds no employee", async () => {
  using directory = mkdtempDisposableSync(join(tmpdir(), "pos-"));
  const db = openDatabase(join(directory.path, "test.sqlite"));
  const auth = createAuth(db);

  await createAdmin(auth, owner);
  const ownerCookie = await signIn(auth, owner);

  for (const mistake of [{ name: "   " }, { password: "short" }, { email: owner.email }]) {
    const refused = await auth.handler(
      postRequest("/admin/create-user", { ...ravi, ...mistake }, ownerCookie),
    );
    assert.equal(refused.status, 400);
  }

  assert.equal(db.select().from(user).all().length, 1);

  db.$client.close();
});

test("admin resets an employee's password, which signs the employee out", async () => {
  using directory = mkdtempDisposableSync(join(tmpdir(), "pos-"));
  const db = openDatabase(join(directory.path, "test.sqlite"));
  const auth = createAuth(db);

  await createAdmin(auth, owner);
  const { user: savedRavi } = await auth.api.createUser({ body: ravi });
  const ownerCookie = await signIn(auth, owner);
  const raviCookie = await signIn(auth, ravi);
  const newPassword = "ravi-new-password";

  const reset = await auth.handler(
    postRequest("/admin/set-user-password", { userId: savedRavi.id, newPassword }, ownerCookie),
  );
  assert.equal(reset.status, 200);

  const raviSession = await auth.api.getSession({ headers: new Headers({ cookie: raviCookie }) });
  assert.equal(raviSession, null);

  const ownerSession = await auth.api.getSession({ headers: new Headers({ cookie: ownerCookie }) });
  assert.equal(ownerSession?.user.email, owner.email);

  await assert.rejects(signIn(auth, ravi), /Invalid email or password/);
  await signIn(auth, { ...ravi, password: newPassword });

  db.$client.close();
});

test("a refused password reset changes nothing", async () => {
  using directory = mkdtempDisposableSync(join(tmpdir(), "pos-"));
  const db = openDatabase(join(directory.path, "test.sqlite"));
  const auth = createAuth(db);

  await createAdmin(auth, owner);
  const { user: savedRavi } = await auth.api.createUser({ body: ravi });
  const ownerCookie = await signIn(auth, owner);
  const raviCookie = await signIn(auth, ravi);

  const resetWith = (newPassword: string, cookie?: string) =>
    auth.handler(
      postRequest("/admin/set-user-password", { userId: savedRavi.id, newPassword }, cookie),
    );

  assert.equal((await resetWith("short", ownerCookie)).status, 400);
  assert.equal((await resetWith("ravi-new-password", raviCookie)).status, 403);
  assert.equal((await resetWith("ravi-new-password")).status, 401);

  const raviSession = await auth.api.getSession({ headers: new Headers({ cookie: raviCookie }) });
  assert.equal(raviSession?.user.email, ravi.email);
  await signIn(auth, ravi);

  db.$client.close();
});
