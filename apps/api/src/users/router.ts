import { newUserSchema, resetPasswordSchema } from "@point-of-sale/schemas/users";

import { adminProcedure, router } from "#trpc/trpc.ts";

import { addUser } from "./add-user.ts";
import { resetPassword } from "./reset-password.ts";

export const usersRouter = router({
  addEmployee: adminProcedure
    .input(newUserSchema)
    .mutation(({ ctx, input }) => addUser(ctx.db, { ...input, role: "employee" }, ctx.user.id)),

  resetPassword: adminProcedure
    .input(resetPasswordSchema)
    .mutation(({ ctx, input }) => resetPassword(ctx.db, input, ctx.user.id)),
});
