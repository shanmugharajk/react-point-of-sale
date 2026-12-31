import type { PasswordReset } from "@point-of-sale/schemas/users";
import { TRPCError } from "@trpc/server";
import { hashPassword } from "better-auth/crypto";
import { and, eq } from "drizzle-orm";

import type { Database } from "#db/database.ts";
import { account, session, user } from "#db/schemas/accounts.ts";
import { auditLog } from "#db/schemas/audit-log.ts";

// Saves the new password, signs the employee out everywhere and writes the audit log entry together,
// or changes nothing.
export async function resetPassword(
  db: Database,
  { employeeId, newPassword }: PasswordReset,
  resetBy: { id: string; name: string },
) {
  const resetAt = new Date();

  // Hash before the transaction. An await inside it could leave a half-finished reset.
  const passwordHash = await hashPassword(newPassword);

  db.transaction(
    (tx) => {
      const employee = tx
        .select()
        .from(user)
        .where(and(eq(user.id, employeeId), eq(user.role, "employee")))
        .get();

      if (!employee) throw new TRPCError({ code: "NOT_FOUND", message: "Employee not found." });

      tx.update(account)
        .set({ password: passwordHash, updatedAt: resetAt })
        .where(and(eq(account.userId, employeeId), eq(account.providerId, "credential")))
        .run();

      tx.delete(session).where(eq(session.userId, employeeId)).run();

      tx.insert(auditLog)
        .values({
          userId: resetBy.id,
          userName: resetBy.name,
          module: "user",
          action: "passwordReset",
          details: { id: employeeId, name: employee.name },
          createdAt: resetAt,
        })
        .run();
    },
    { behavior: "immediate" },
  );
}
