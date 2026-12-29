import { roleSchema } from "@point-of-sale/schemas/users";
import { createFileRoute, Outlet, redirect, useRouter } from "@tanstack/react-router";

import { authClient } from "@/auth";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";

// Every page in the _signed-in folder opens only for signed-in staff.
export const Route = createFileRoute("/_signed-in")({
  beforeLoad: async () => {
    const { data: session, error } = await authClient.getSession();

    if (error) throw new Error("Could not check who is signed in", { cause: error });
    if (!session) throw redirect({ to: "/login" });

    // Better Auth allows any text as a role, so check it's one of ours.
    return { user: { ...session.user, role: roleSchema.parse(session.user.role) } };
  },
  component: SignedInLayout,
  errorComponent: ServerUnreachable,
});

function SignedInLayout() {
  const router = useRouter();

  async function signOut() {
    await authClient.signOut();

    // Checks the session again, which opens the login page.
    await router.invalidate();
  }

  return (
    <>
      <header className="flex items-center justify-between border-b px-8 py-3">
        <span className="font-semibold">Point of Sale</span>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button variant="outline" onClick={signOut}>
            Sign out
          </Button>
        </div>
      </header>
      <Outlet />
      <Toaster />
    </>
  );
}

function ServerUnreachable() {
  const router = useRouter();

  return (
    <main className="p-8">
      <p role="alert">Can't reach the server.</p>
      <Button variant="outline" onClick={() => router.invalidate()} className="mt-4">
        Try again
      </Button>
    </main>
  );
}
