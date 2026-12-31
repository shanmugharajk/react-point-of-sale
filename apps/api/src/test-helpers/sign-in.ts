import assert from "node:assert/strict";

import { createAuth } from "#auth/better-auth.ts";
import type { Auth } from "#auth/better-auth.ts";
import type { Database } from "#db/database.ts";
import { appRouter } from "#trpc/router.ts";
import { createContext } from "#trpc/trpc.ts";

type Login = { email: string; password: string };

// Signs in and returns the session cookie.
export async function signIn(auth: Auth, { email, password }: Login) {
  const { headers } = await auth.api.signInEmail({
    body: { email, password },
    returnHeaders: true,
  });
  const [sessionCookie] = headers.getSetCookie();
  assert.ok(sessionCookie);

  return sessionCookie;
}

// Signs in and calls the API directly, without HTTP. app.test.ts covers the web addresses.
export async function signInToApi(db: Database, login: Login) {
  const auth = createAuth(db);
  const cookie = await signIn(auth, login);

  return appRouter.createCaller(await createContext(db, auth, new Headers({ cookie })));
}
