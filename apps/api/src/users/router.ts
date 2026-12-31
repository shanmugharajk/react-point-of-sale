import { editUserSchema, newUserSchema, resetPasswordSchema } from "@point-of-sale/schemas/users";
import { sql } from "drizzle-orm";

import { user } from "#db/schemas/accounts.ts";
import { adminProcedure, router } from "#trpc/trpc.ts";

import { addUser } from "./add-user.ts";
import { editUser } from "./edit-user.ts";
import { resetPassword } from "./reset-password.ts";

export const usersRouter = router({
  // All users, sorted by name. Without nocase, "anita" would come after "Owner".
  list: adminProcedure.query(({ ctx }) =>
    ctx.db
      .select({ id: user.id, name: user.name, email: user.email, role: user.role })
      .from(user)
      .orderBy(sql`${user.name} collate nocase`)
      .all(),
  ),

  addEmployee: adminProcedure
    .input(newUserSchema)
    .mutation(({ ctx, input }) => addUser(ctx.db, { ...input, role: "employee" }, ctx.user)),

  edit: adminProcedure
    .input(editUserSchema)
    .mutation(({ ctx, input }) => editUser(ctx.db, input, ctx.user)),

  resetPassword: adminProcedure
    .input(resetPasswordSchema)
    .mutation(({ ctx, input }) => resetPassword(ctx.db, input, ctx.user)),
});
