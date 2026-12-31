import { createRootRoute, Outlet } from "@tanstack/react-router";

import { Toaster } from "@/components/ui/sonner";

export const Route = createRootRoute({ component: Root });

// Toasts live here, so they stay when the page underneath fails or changes.
function Root() {
  return (
    <>
      <Outlet />
      <Toaster />
    </>
  );
}
