import { newUserSchema } from "@point-of-sale/schemas/users";

import { adminProcedure, router } from "#trpc/trpc.ts";

import { addUser } from "./add-user.ts";

export const usersRouter = router({
  addEmployee: adminProcedure
    .input(newUserSchema)
    .mutation(({ ctx, input }) => addUser(ctx.db, { ...input, role: "employee" }, ctx.user.id)),
});
