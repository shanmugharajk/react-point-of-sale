import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { admin } from "better-auth/plugins";
import { adminAc, userAc } from "better-auth/plugins/admin/access";

import type { openDatabase } from "#db/index.ts";
import * as schema from "#db/schemas/index.ts";

export function createAuth(db: ReturnType<typeof openDatabase>) {
  return betterAuth({
    // The address people open in the browser. Sign-in requests from other sites are refused.
    baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:5173",
    database: drizzleAdapter(db, { provider: "sqlite", schema }),
    emailAndPassword: { enabled: true, disableSignUp: true },
    plugins: [admin({ defaultRole: "employee", roles: { admin: adminAc, employee: userAc } })],
  });
}
