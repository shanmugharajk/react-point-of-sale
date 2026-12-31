import assert from "node:assert/strict";
import { test } from "node:test";

import { account, session, user } from "#db/schemas/accounts.ts";
import { testDatabase } from "#test-helpers/database.ts";
import { owner, ravi } from "#test-helpers/people.ts";
import { signIn } from "#test-helpers/sign-in.ts";
import { addUser } from "#users/add-user.ts";

import { createAuth } from "./better-auth.ts";

function postRequest(path: string, body: object, cookie = "") {
  return new Request(`http://localhost:5173/api/auth${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "http://localhost:5173", cookie },
    body: JSON.stringify(body),
  });
}

test("a new admin can sign in and the password is stored hashed", async (t) => {
  const db = testDatabase(t);
  const auth = createAuth(db);

  await addUser(db, owner, null);
  await auth.api.signInEmail({ body: { email: owner.email, password: owner.password } });

  assert.equal(db.select().from(user).get()?.role, "admin");

  const storedPassword = db.select().from(account).get()?.password;
  assert.ok(storedPassword);
  assert.ok(!storedPassword.includes(owner.password));
});

test("a wrong password starts no session", async (t) => {
  const db = testDatabase(t);
  const auth = createAuth(db);

  await addUser(db, owner, null);

  const response = await auth.handler(
    postRequest("/sign-in/email", { email: owner.email, password: "wrong-password" }),
  );
  assert.equal(response.status, 401);
  assert.equal(response.headers.getSetCookie().length, 0);
  assert.equal(db.select().from(session).all().length, 0);
});

test("public signup is refused", async (t) => {
  const db = testDatabase(t);
  const auth = createAuth(db);

  // No role here. Better Auth refuses any request that sends one, even when signup is on.
  const { name, email, password } = ravi;
  const signUp = await auth.handler(postRequest("/sign-up/email", { name, email, password }));
  assert.equal(signUp.status, 400);
  assert.match(await signUp.text(), /EMAIL_PASSWORD_SIGN_UP_DISABLED/);
  assert.equal(db.select().from(user).all().length, 0);
});

test("Better Auth's own ways to change people are off, because they skip the audit log", async (t) => {
  const db = testDatabase(t);
  const auth = createAuth(db);

  await addUser(db, owner, null);
  const ownerCookie = await signIn(auth, owner);
  const usersBefore = db.select().from(user).all();
  const accountsBefore = db.select().from(account).all();

  const newPassword = "a-new-password";
  const requests = [
    postRequest("/update-user", { name: "Boss" }, ownerCookie),
    postRequest("/change-password", { currentPassword: owner.password, newPassword }, ownerCookie),
  ];

  for (const request of requests) {
    assert.equal((await auth.handler(request)).status, 404, request.url);
  }

  assert.deepEqual(db.select().from(user).all(), usersBefore);
  assert.deepEqual(db.select().from(account).all(), accountsBefore);
});
