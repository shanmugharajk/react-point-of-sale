import assert from "node:assert/strict";

import { createAuth } from "#auth/better-auth.ts";
import type { Database } from "#db/database.ts";
import { appRouter } from "#trpc/router.ts";
import { createContext } from "#trpc/trpc.ts";

// Calls the API the way the browser does, with the cookie from signing in.
export async function signInToApi(db: Database, person: { email: string; password: string }) {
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
