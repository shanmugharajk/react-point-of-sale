import { auditLogRouter } from "#audit-log/router.ts";
import { usersRouter } from "#users/router.ts";

import { router } from "./trpc.ts";

// Everything the web app can call. Each feature keeps its own router next to its code.
export const appRouter = router({
  users: usersRouter,
  auditLog: auditLogRouter,
});

export type AppRouter = typeof appRouter;
