import { z } from "zod";

export const roles = ["admin", "employee"] as const;
export type Role = (typeof roles)[number];

export const minPasswordLength = 8;
export const maxPasswordLength = 128;

const newPassword = z
  .string()
  .min(minPasswordLength, `Use at least ${minPasswordLength} characters.`)
  .max(maxPasswordLength, `Use at most ${maxPasswordLength} characters.`);

const personName = z.string().trim().min(1, "Enter a name.");

// Accounts keep emails in lower case, because sign-in looks them up that way.
function emailField(emptyMessage: string) {
  return z
    .string()
    .trim()
    .pipe(
      z
        .email({
          error: ({ input }) =>
            input === "" ? emptyMessage : "Enter a full email, like name@shop.com.",
        })
        .toLowerCase(),
    );
}

export const loginSchema = z.object({
  email: emailField("Enter your email."),
  password: z
    .string()
    .min(1, "Enter your password.")
    .max(maxPasswordLength, `Passwords have at most ${maxPasswordLength} characters.`),
});

export const newUserSchema = z.object({
  name: personName,
  email: emailField("Enter an email."),
  password: newPassword,
});
export type NewUser = z.infer<typeof newUserSchema>;

export const editUserSchema = z.object({
  userId: z.string(),
  name: personName,
  email: emailField("Enter an email."),
});
export type UserEdit = z.infer<typeof editUserSchema>;

export const resetPasswordSchema = z.object({ employeeId: z.string(), newPassword });
export type PasswordReset = z.infer<typeof resetPasswordSchema>;
