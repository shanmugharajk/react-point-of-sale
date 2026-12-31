import assert from "node:assert/strict";
import { test } from "node:test";

import { createAuth } from "#auth/better-auth.ts";
import { testDatabase } from "#test-helpers/database.ts";
import { owner } from "#test-helpers/people.ts";
import { addUser } from "#users/add-user.ts";

import { createApp } from "./app.ts";

test("the addresses the browser calls work", async (t) => {
  const db = testDatabase(t);
  const app = createApp(db, createAuth(db));
  await addUser(db, owner, null);

  const signIn = await app.request("/api/auth/sign-in/email", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "http://localhost:5173" },
    body: JSON.stringify({ email: owner.email, password: owner.password }),
  });
  assert.equal(signIn.status, 200);

  const [cookie] = signIn.headers.getSetCookie();
  assert.ok(cookie);

  const users = await app.request("/api/trpc/users.list", { headers: { cookie } });
  assert.equal(users.status, 200);
  assert.match(await users.text(), /owner@shop\.test/);

  assert.equal((await app.request("/api/health")).status, 200);
  assert.equal((await app.request("/api/unknown")).status, 404);
});
