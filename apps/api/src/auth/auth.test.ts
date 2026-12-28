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

function postRequest(path: string, body: object) {
  return new Request(`http://localhost:5173/api/auth${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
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

  const signIn = await auth.handler(
    postRequest("/sign-in/email", { email: owner.email, password: owner.password }),
  );
  assert.equal(signIn.status, 200);

  const [sessionCookie] = signIn.headers.getSetCookie();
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

  const signIn = await auth.handler(
    postRequest("/sign-in/email", { email: owner.email, password: "wrong-password" }),
  );
  assert.equal(signIn.status, 401);
  assert.equal(signIn.headers.getSetCookie().length, 0);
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
