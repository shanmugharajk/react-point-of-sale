import { z } from "zod";

export const roles = ["admin", "employee"] as const;
export const roleSchema = z.enum(roles);
export type Role = z.infer<typeof roleSchema>;

export const minPasswordLength = 8;

const newPassword = z
  .string()
  .min(minPasswordLength, `Use at least ${minPasswordLength} characters.`);

export const newUserSchema = z.object({
  name: z.string().trim().min(1, "Enter a name."),
  // Better Auth looks emails up in lower case when someone signs in.
  email: z
    .email({
      error: ({ input }) =>
        input === "" ? "Enter an email." : "Enter a full email, like name@shop.com.",
    })
    .toLowerCase(),
  password: newPassword,
});

export const resetPasswordSchema = z.object({ employeeId: z.string(), newPassword });
