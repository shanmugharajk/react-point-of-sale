import { roleSchema } from "@point-of-sale/schemas/users";
import { initTRPC, TRPCError } from "@trpc/server";

import type { createAuth } from "#auth/better-auth.ts";
import type { Database } from "#db/database.ts";
import { isDevelopment } from "#env.ts";

// Reads who is signed in, once per request.
export async function createContext(
  db: Database,
  auth: ReturnType<typeof createAuth>,
  headers: Headers,
) {
  const session = await auth.api.getSession({ headers });

  if (!session) return { db, user: null };

  // Better Auth allows any text as a role, so check it's one of ours.
  return { db, user: { ...session.user, role: roleSchema.parse(session.user.role) } };
}

// Error responses include the server's stack trace in development only.
const t = initTRPC.context<typeof createContext>().create({ isDev: isDevelopment });

export const router = t.router;

// Refuses anyone who isn't signed in as admin.
export const adminProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.user) throw new TRPCError({ code: "UNAUTHORIZED" });
  if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });

  return next({ ctx: { user: ctx.user } });
});
