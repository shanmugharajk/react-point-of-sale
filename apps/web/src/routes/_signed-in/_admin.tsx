import { createFileRoute, Outlet } from "@tanstack/react-router";

import { AdminOnly } from "@/components/admin-only";

// Every page in the _admin folder shows only to admin. The API refuses employees too.
export const Route = createFileRoute("/_signed-in/_admin")({ component: AdminPages });

function AdminPages() {
  const { user } = Route.useRouteContext();

  return user.role === "admin" ? <Outlet /> : <AdminOnly />;
}
