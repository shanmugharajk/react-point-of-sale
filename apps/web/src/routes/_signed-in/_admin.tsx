import { createFileRoute } from "@tanstack/react-router";

import { AdminOnly } from "@/components/admin-only";
import { PageFailed } from "@/components/page-failed";

class AdminOnlyError extends Error {}

// Every page in the _admin folder opens only for admin. The API refuses employees too.
export const Route = createFileRoute("/_signed-in/_admin")({
  beforeLoad: ({ context }) => {
    if (context.user.role !== "admin") throw new AdminOnlyError();
  },
  errorComponent: ({ error }) => (error instanceof AdminOnlyError ? <AdminOnly /> : <PageFailed />),
});
