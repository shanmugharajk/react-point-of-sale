import { minPasswordLength } from "@point-of-sale/schemas/users";
import type { Role } from "@point-of-sale/schemas/users";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { createAuthMiddleware, isAPIError } from "better-auth/api";
import { admin } from "better-auth/plugins";
import { adminAc, userAc } from "better-auth/plugins/admin/access";

import type { Database } from "#db/database.ts";
import * as schema from "#db/schemas/accounts.ts";
import { env } from "#env.ts";

// Resetting a password also signs that person out everywhere. Better Auth would leave them signed in.
const signOutAfterPasswordReset = createAuthMiddleware(async (ctx) => {
  if (ctx.path !== "/admin/set-user-password") return;
  if (isAPIError(ctx.context.returned)) return;

  await ctx.context.internalAdapter.deleteUserSessions(ctx.body.userId);
});

export function createAuth(db: Database) {
  return betterAuth({
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, { provider: "sqlite", schema }),

    // These change staff access without writing to the audit log. Add users with addUser instead.
    disabledPaths: [
      "/admin/create-user",
      "/admin/update-user",
      "/admin/set-role",
      "/admin/ban-user",
      "/admin/unban-user",
      "/admin/remove-user",
      "/admin/impersonate-user",
    ],

    emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength },
    hooks: { after: signOutAfterPasswordReset },
    plugins: [
      admin({
        defaultRole: "employee" satisfies Role,
        roles: { admin: adminAc, employee: userAc },
      }),
    ],
  });
}
