import { initTRPC, TRPCError } from "@trpc/server";

import type { Auth } from "#auth/better-auth.ts";
import type { Database } from "#db/database.ts";
import { isDevelopment } from "#env.ts";

// Reads who is signed in, once per request.
export async function createContext(db: Database, auth: Auth, headers: Headers) {
  const session = await auth.api.getSession({ headers });

  return { db, user: session?.user ?? null };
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
