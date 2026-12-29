import { z } from "zod";

export const minPasswordLength = 8;

const newPassword = z
  .string()
  .min(minPasswordLength, `Use at least ${minPasswordLength} characters.`);

export const newUserSchema = z.object({
  name: z.string().trim().min(1, "Enter a name."),
  email: z.email({
    error: ({ input }) =>
      input === "" ? "Enter an email." : "Enter a full email, like name@shop.com.",
  }),
  password: newPassword,
});

export const resetPasswordSchema = z.object({ newPassword });
