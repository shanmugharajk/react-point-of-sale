import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware, isAPIError } from "better-auth/api";
import { admin } from "better-auth/plugins";
import { adminAc, userAc } from "better-auth/plugins/admin/access";
import { z } from "zod";

import type { openDatabase } from "#db/index.ts";
import * as schema from "#db/schemas/index.ts";
import { env } from "#env.ts";

const minPasswordLength = 8;

const newUserSchema = z.object({
  name: z.string().trim().min(1, "Name is required."),
  password: z
    .string("Password is required.")
    .min(minPasswordLength, `Password must have at least ${minPasswordLength} characters.`),
});

// Better Auth accepts blank names and short passwords for new users, so refuse them first.
const checkNewUser = createAuthMiddleware(async (ctx) => {
  if (ctx.path !== "/admin/create-user") return;

  const newUser = newUserSchema.safeParse(ctx.body);

  if (!newUser.success) {
    throw new APIError("BAD_REQUEST", { message: newUser.error.issues[0]?.message });
  }

  return { context: { body: newUser.data } };
});

// Resetting a password also signs that person out everywhere. Better Auth would leave them signed in.
const signOutAfterPasswordReset = createAuthMiddleware(async (ctx) => {
  if (ctx.path !== "/admin/set-user-password") return;
  if (isAPIError(ctx.context.returned)) return;

  await ctx.context.internalAdapter.deleteUserSessions(ctx.body.userId);
});

export function createAuth(db: ReturnType<typeof openDatabase>) {
  return betterAuth({
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, { provider: "sqlite", schema }),
    emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength },
    hooks: { before: checkNewUser, after: signOutAfterPasswordReset },
    plugins: [admin({ defaultRole: "employee", roles: { admin: adminAc, employee: userAc } })],
  });
}
