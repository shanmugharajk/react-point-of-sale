import type { AppRouter } from "@point-of-sale/api/types";
import { createTRPCClient, httpBatchLink, routerType } from "@trpc/client";

export const trpc = createTRPCClient({
  router: routerType<AppRouter>(),
  links: [
    httpBatchLink({
      url: "/api/trpc",
      // Gives up after 15 seconds, so a form never waits forever.
      fetch: (url, options) => fetch(url, { ...options, signal: AbortSignal.timeout(15_000) }),
    }),
  ],
});
