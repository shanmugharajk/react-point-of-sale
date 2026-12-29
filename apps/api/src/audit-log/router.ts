import { desc, eq } from "drizzle-orm";

import { auditLog, user } from "#db/schemas/index.ts";
import { adminProcedure, router } from "#trpc/trpc.ts";

export const auditLogRouter = router({
  // Newest first.
  list: adminProcedure.query(({ ctx }) =>
    ctx.db
      .select({
        id: auditLog.id,
        createdAt: auditLog.createdAt,
        actorName: user.name,
        recordType: auditLog.recordType,
        action: auditLog.action,
        newValues: auditLog.newValues,
      })
      .from(auditLog)
      .leftJoin(user, eq(auditLog.actorId, user.id))
      .orderBy(desc(auditLog.id))
      .all(),
  ),
});
