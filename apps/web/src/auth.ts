import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  fetchOptions: {
    // With no connection, fetch throws. Return an error response instead, so pages can show a message.
    customFetchImpl: (url, options) => fetch(url, options).catch(() => Response.error()),
  },
});
