import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { admin } from "better-auth/plugins";
import { adminAc, userAc } from "better-auth/plugins/admin/access";

import type { openDatabase } from "#db/index.ts";
import * as schema from "#db/schemas/index.ts";
import { env } from "#env.ts";

export function createAuth(db: ReturnType<typeof openDatabase>) {
  return betterAuth({
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, { provider: "sqlite", schema }),
    emailAndPassword: { enabled: true, disableSignUp: true },
    plugins: [admin({ defaultRole: "employee", roles: { admin: adminAc, employee: userAc } })],
  });
}
