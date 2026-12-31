import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { authClient } from "@/auth";
import { PageFailed } from "@/components/page-failed";
import { AppShell } from "@/components/shell/app-shell";

// Every page in the _signed-in folder opens only for signed-in staff.
export const Route = createFileRoute("/_signed-in")({
  beforeLoad: async () => {
    const { data: session, error } = await authClient.getSession();

    if (error) throw new Error("Could not check who is signed in", { cause: error });
    if (!session) throw redirect({ to: "/login" });

    return { user: session.user };
  },
  component: SignedInLayout,
  errorComponent: PageFailed,
});

function SignedInLayout() {
  const { user } = Route.useRouteContext();

  return (
    <AppShell user={user}>
      <Outlet />
    </AppShell>
  );
}
