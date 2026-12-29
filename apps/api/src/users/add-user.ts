import type { Role } from "@point-of-sale/schemas/users";
import { TRPCError } from "@trpc/server";
import { hashPassword } from "better-auth/crypto";
import { eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";

import type { Database } from "#db/database.ts";
import { account, user } from "#db/schemas/accounts.ts";
import { auditLog } from "#db/schemas/audit-log.ts";

type NewUser = { name: string; email: string; password: string; role: Role };

// Saves the user, their password and the audit log entry together, or saves nothing.
export async function addUser(db: Database, newUser: NewUser, actorId: string | null) {
  const { name, email, role } = newUser;
  const userId = randomUUID();
  const createdAt = new Date();

  // Hash before the transaction. An await inside it could leave a half-saved user.
  const passwordHash = await hashPassword(newUser.password);

  db.transaction((tx) => {
    const userWithSameEmail = tx.select().from(user).where(eq(user.email, email)).get();

    if (userWithSameEmail) {
      throw new TRPCError({ code: "CONFLICT", message: "Someone already uses this email." });
    }

    tx.insert(user)
      .values({ id: userId, name, email, role, createdAt, updatedAt: createdAt })
      .run();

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
        createdAt,
        actorId,
        recordType: "user",
        recordId: userId,
        action: "added",
        newValues: { name, email, role },
      })
      .run();
  });
}
