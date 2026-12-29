import { adminClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import { z } from "zod";

export const authClient = createAuthClient({
  plugins: [adminClient()],
  fetchOptions: {
    // With no connection, fetch throws. Return an error response instead, so pages can show a message.
    customFetchImpl: (url, options) => fetch(url, options).catch(() => Response.error()),
  },
});

// Checked while typing a password for someone. The API refuses short ones too.
export const newPasswordSchema = z.string().min(8, "Use at least 8 characters.");
