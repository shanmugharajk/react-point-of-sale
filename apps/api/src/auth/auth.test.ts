import { eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { mkdtempDisposableSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { openDatabase } from "#db/database.ts";
import { account, session, user } from "#db/schemas/accounts.ts";
import { addUser } from "#users/add-user.ts";

import { createAuth } from "./better-auth.ts";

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

async function signIn(
  auth: ReturnType<typeof createAuth>,
  person: { email: string; password: string },
) {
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

  await addUser(db, owner, null);
  await auth.api.signInEmail({ body: { email: owner.email, password: owner.password } });

  assert.equal(db.select().from(user).get()?.role, "admin");

  const storedPassword = db.select().from(account).get()?.password;
  assert.ok(storedPassword);
  assert.ok(!storedPassword.includes(owner.password));

  db.$client.close();
});

test("the right password starts a session", async () => {
  using directory = mkdtempDisposableSync(join(tmpdir(), "pos-"));
  const db = openDatabase(join(directory.path, "test.sqlite"));
  const auth = createAuth(db);

  await addUser(db, owner, null);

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

  await addUser(db, owner, null);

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

test("only admin can list users", async () => {
  using directory = mkdtempDisposableSync(join(tmpdir(), "pos-"));
  const db = openDatabase(join(directory.path, "test.sqlite"));
  const auth = createAuth(db);

  await addUser(db, owner, null);
  await addUser(db, ravi, null);
  const ownerCookie = await signIn(auth, owner);
  const raviCookie = await signIn(auth, ravi);

  assert.equal((await auth.handler(listUsersRequest(ownerCookie))).status, 200);
  assert.equal((await auth.handler(listUsersRequest(raviCookie))).status, 403);
  assert.equal((await auth.handler(listUsersRequest())).status, 401);

  db.$client.close();
});

test("Better Auth's own ways to change staff are off, because they skip the audit log", async () => {
  using directory = mkdtempDisposableSync(join(tmpdir(), "pos-"));
  const db = openDatabase(join(directory.path, "test.sqlite"));
  const auth = createAuth(db);

  await addUser(db, owner, null);
  await addUser(db, ravi, null);
  const ownerCookie = await signIn(auth, owner);
  const usersBefore = db.select().from(user).all();
  const userId = usersBefore.find(({ email }) => email === ravi.email)?.id;
  assert.ok(userId);

  const requests = [
    postRequest("/admin/create-user", { ...ravi, email: "meena@shop.test" }, ownerCookie),
    postRequest("/admin/update-user", { userId, data: { name: "Raj" } }, ownerCookie),
    postRequest("/admin/set-role", { userId, role: "admin" }, ownerCookie),
    postRequest("/admin/ban-user", { userId }, ownerCookie),
    postRequest("/admin/unban-user", { userId }, ownerCookie),
    postRequest("/admin/remove-user", { userId }, ownerCookie),
    postRequest("/admin/impersonate-user", { userId }, ownerCookie),
  ];

  for (const request of requests) {
    assert.equal((await auth.handler(request)).status, 404, request.url);
  }

  assert.deepEqual(db.select().from(user).all(), usersBefore);

  db.$client.close();
});

test("admin resets an employee's password, which signs the employee out", async () => {
  using directory = mkdtempDisposableSync(join(tmpdir(), "pos-"));
  const db = openDatabase(join(directory.path, "test.sqlite"));
  const auth = createAuth(db);

  await addUser(db, owner, null);
  await addUser(db, ravi, null);
  const savedRavi = db.select().from(user).where(eq(user.email, ravi.email)).get();
  assert.ok(savedRavi);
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

  await addUser(db, owner, null);
  await addUser(db, ravi, null);
  const savedRavi = db.select().from(user).where(eq(user.email, ravi.email)).get();
  assert.ok(savedRavi);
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
