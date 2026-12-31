import { maxPasswordLength, minPasswordLength, roles } from "@point-of-sale/schemas/users";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";

import type { Database } from "#db/database.ts";
import * as schema from "#db/schemas/accounts.ts";
import { env } from "#env.ts";

export function createAuth(db: Database) {
  return betterAuth({
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, { provider: "sqlite", schema }),

    // These change people without writing to the audit log. Use the functions in users/ instead.
    disabledPaths: ["/update-user", "/change-password"],

    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength,
      maxPasswordLength,
    },

    // Adds the role to the session. Requests can't set it.
    user: { additionalFields: { role: { type: [...roles], required: true, input: false } } },
  });
}

export type Auth = ReturnType<typeof createAuth>;
