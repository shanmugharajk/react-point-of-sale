import type { NewUser, Role } from "@point-of-sale/schemas/users";
import { TRPCError } from "@trpc/server";
import { hashPassword } from "better-auth/crypto";
import { randomUUID } from "node:crypto";

import type { Database } from "#db/database.ts";
import { account, user } from "#db/schemas/accounts.ts";
import { auditLog } from "#db/schemas/audit-log.ts";

// Saves the user, their password and the audit log entry together, or saves nothing.
export async function addUser(
  db: Database,
  newUser: NewUser & { role: Role },
  // Null only for create-admin.ts, which runs in the terminal with nobody signed in.
  addedBy: { id: string; name: string } | null,
) {
  const { name, email, role } = newUser;
  const userId = randomUUID();
  const createdAt = new Date();

  // Hash before the transaction. An await inside it could leave a half-saved user.
  const passwordHash = await hashPassword(newUser.password);

  db.transaction(
    (tx) => {
      const savedUser = tx
        .insert(user)
        .values({ id: userId, name, email, role, createdAt, updatedAt: createdAt })
        .onConflictDoNothing({ target: user.email })
        .returning()
        .get();

      if (!savedUser) {
        throw new TRPCError({ code: "CONFLICT", message: "Someone already uses this email." });
      }

      // Better Auth checks this row when the user signs in with a password.
      tx.insert(account)
        .values({
          id: randomUUID(),
          accountId: userId,
          providerId: "credential",
          userId,
          password: passwordHash,
          createdAt,
          updatedAt: createdAt,
        })
        .run();

      tx.insert(auditLog)
        .values({
          userId: addedBy?.id,
          userName: addedBy?.name,
          module: "user",
          action: "added",
          details: { id: userId, name, new: savedUser },
          createdAt,
        })
        .run();
    },
    { behavior: "immediate" },
  );
}
