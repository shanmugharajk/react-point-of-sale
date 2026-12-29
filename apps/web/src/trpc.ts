import type { AppRouter } from "@point-of-sale/api/trpc";
import { createTRPCClient, httpBatchLink, routerType } from "@trpc/client";

export const trpc = createTRPCClient({
  router: routerType<AppRouter>(),
  links: [httpBatchLink({ url: "/api/trpc" })],
});
