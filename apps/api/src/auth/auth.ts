import type { createAuth } from "./better-auth.ts";

type NewAdmin = { name: string; email: string; password: string };

export async function createAdmin(auth: ReturnType<typeof createAuth>, newAdmin: NewAdmin) {
  const name = newAdmin.name.trim();

  if (!name) {
    throw new Error("Name is required.");
  }

  const { password } = await auth.$context;
  const { minPasswordLength } = password.config;

  // Better Auth skips this check when the server creates a user.
  if (newAdmin.password.length < minPasswordLength) {
    throw new Error(`Password must have at least ${minPasswordLength} characters.`);
  }

  await auth.api.createUser({ body: { ...newAdmin, name, role: "admin" } });
}
