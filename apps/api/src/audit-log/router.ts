import { pageSchema } from "@point-of-sale/schemas/pages";
import { desc, eq } from "drizzle-orm";

import { user } from "#db/schemas/accounts.ts";
import { auditLog } from "#db/schemas/audit-log.ts";
import { adminProcedure, router } from "#trpc/trpc.ts";

const logsPerPage = 50;

export const auditLogRouter = router({
  // One page of logs, newest first.
  list: adminProcedure.input(pageSchema).query(({ ctx, input }) => {
    const logs = ctx.db
      .select({
        id: auditLog.id,
        userName: user.name,
        module: auditLog.module,
        action: auditLog.action,
        details: auditLog.details,
        createdAt: auditLog.createdAt,
      })
      .from(auditLog)
      .leftJoin(user, eq(auditLog.userId, user.id))
      .orderBy(desc(auditLog.id))
      // One extra log tells us there is a next page.
      .limit(logsPerPage + 1)
      .offset((input.page - 1) * logsPerPage)
      .all();

    return {
      logs: logs.slice(0, logsPerPage),
      hasNextPage: logs.length > logsPerPage,
    };
  }),
});
