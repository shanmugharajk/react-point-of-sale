import type { Auth } from "@point-of-sale/api/types";
import { inferAdditionalFields } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  // Tells TypeScript that a signed-in user has a role.
  plugins: [inferAdditionalFields<Auth>()],
  fetchOptions: {
    // With no connection, fetch throws. Return an error response instead, so pages can show a message.
    customFetchImpl: (url, options) => fetch(url, options).catch(() => Response.error()),
  },
});

export type SignedInUser = typeof authClient.$Infer.Session.user;
