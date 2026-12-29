import { createFileRoute, Outlet, redirect, useRouter } from "@tanstack/react-router";

import { authClient } from "@/auth.ts";

// Every page in the _signed-in folder opens only for signed-in staff.
export const Route = createFileRoute("/_signed-in")({
  beforeLoad: async () => {
    const { data: session, error } = await authClient.getSession();

    if (error) throw new Error("Could not check who is signed in", { cause: error });
    if (!session) throw redirect({ to: "/login" });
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
      <header className="flex items-center justify-between border-b border-gray-200 px-8 py-3">
        <span className="font-semibold">Point of Sale</span>
        <button
          type="button"
          onClick={signOut}
          className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium hover:bg-gray-50"
        >
          Sign out
        </button>
      </header>
      <Outlet />
    </>
  );
}

function ServerUnreachable() {
  const router = useRouter();

  return (
    <main className="p-8">
      <p role="alert">Can't reach the server.</p>
      <button
        type="button"
        onClick={() => router.invalidate()}
        className="mt-4 rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium hover:bg-gray-50"
      >
        Try again
      </button>
    </main>
  );
}
