import type { createAuth } from "./better-auth.ts";

type NewAdmin = { name: string; email: string; password: string };

export async function createAdmin(auth: ReturnType<typeof createAuth>, newAdmin: NewAdmin) {
  await auth.api.createUser({ body: { ...newAdmin, role: "admin" } });
}
