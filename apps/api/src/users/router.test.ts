import assert from "node:assert/strict";
import { test } from "node:test";

import { testDatabase } from "#test-helpers/database.ts";
import { owner } from "#test-helpers/people.ts";
import { signInToApi } from "#test-helpers/sign-in.ts";
import { appRouter } from "#trpc/router.ts";

import { addUser } from "./add-user.ts";

const anita = {
  name: "anita",
  email: "anita@shop.test",
  password: "anita-password",
  role: "employee",
} as const;

test("only admin can list users, A to Z in any case", async (t) => {
  const db = testDatabase(t);

  await addUser(db, owner, null);
  await addUser(db, anita, null);
  const ownerApi = await signInToApi(db, owner);
  const anitaApi = await signInToApi(db, anita);
  const signedOutApi = appRouter.createCaller({ db, user: null });

  const users = await ownerApi.users.list();
  assert.deepEqual(
    users.map(({ name, role }) => ({ name, role })),
    [
      { name: "anita", role: "employee" },
      { name: "Owner", role: "admin" },
    ],
  );
  assert.deepEqual(Object.keys(users[0] ?? {}), ["id", "name", "email", "role"]);

  await assert.rejects(anitaApi.users.list(), { code: "FORBIDDEN" });
  await assert.rejects(signedOutApi.users.list(), { code: "UNAUTHORIZED" });
});
