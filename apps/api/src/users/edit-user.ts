import type { UserEdit } from "@point-of-sale/schemas/users";
import { TRPCError } from "@trpc/server";
import { and, eq, ne } from "drizzle-orm";

import type { Database } from "#db/database.ts";
import { user } from "#db/schemas/accounts.ts";
import { auditLog } from "#db/schemas/audit-log.ts";

// Saves the new name and email with the audit log entry, or changes nothing.
export function editUser(
  db: Database,
  { userId, name, email }: UserEdit,
  editedBy: { id: string; name: string },
) {
  const editedAt = new Date();

  db.transaction(
    (tx) => {
      const oldUser = tx.select().from(user).where(eq(user.id, userId)).get();

      if (!oldUser) throw new TRPCError({ code: "NOT_FOUND", message: "User not found." });

      // Nothing to save, so nothing to log.
      if (oldUser.name === name && oldUser.email === email) return;

      const userWithSameEmail = tx
        .select()
        .from(user)
        .where(and(eq(user.email, email), ne(user.id, userId)))
        .get();

      if (userWithSameEmail) {
        throw new TRPCError({ code: "CONFLICT", message: "Someone already uses this email." });
      }

      const newUser = tx
        .update(user)
        .set({ name, email, updatedAt: editedAt })
        .where(eq(user.id, userId))
        .returning()
        .get();

      tx.insert(auditLog)
        .values({
          userId: editedBy.id,
          userName: editedBy.name,
          module: "user",
          action: "edited",
          details: { id: userId, name, old: oldUser, new: newUser },
          createdAt: editedAt,
        })
        .run();
    },
    { behavior: "immediate" },
  );
}
