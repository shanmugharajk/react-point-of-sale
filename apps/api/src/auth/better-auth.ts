import { minPasswordLength } from "@point-of-sale/schemas/users";
import type { Role } from "@point-of-sale/schemas/users";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { admin } from "better-auth/plugins";
import { adminAc, userAc } from "better-auth/plugins/admin/access";

import type { Database } from "#db/database.ts";
import * as schema from "#db/schemas/accounts.ts";
import { env } from "#env.ts";

export function createAuth(db: Database) {
  return betterAuth({
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, { provider: "sqlite", schema }),

    // These change people without writing to the audit log. Use the functions in users/ instead.
    disabledPaths: [
      "/admin/create-user",
      "/admin/update-user",
      "/admin/set-role",
      "/admin/ban-user",
      "/admin/unban-user",
      "/admin/remove-user",
      "/admin/impersonate-user",
      "/admin/set-user-password",
      "/update-user",
      "/change-password",
    ],

    emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength },
    plugins: [
      admin({
        defaultRole: "employee" satisfies Role,
        roles: { admin: adminAc, employee: userAc },
      }),
    ],
  });
}
