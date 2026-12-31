import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { Hono } from "hono";

import type { Auth } from "#auth/better-auth.ts";
import type { Database } from "#db/database.ts";
import { appRouter } from "#trpc/router.ts";
import { createContext } from "#trpc/trpc.ts";

// Everything under /api. server.ts adds the web pages and starts listening.
export function createApp(db: Database, auth: Auth) {
  const app = new Hono();

  app.get("/api/health", (c) => c.json({ ok: true }));

  // Better Auth answers sign-in, sign-out and session requests.
  app.on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw));

  // tRPC answers the shop's own requests, like adding an employee.
  app.all("/api/trpc/*", (c) =>
    fetchRequestHandler({
      endpoint: "/api/trpc",
      req: c.req.raw,
      router: appRouter,
      createContext: () => createContext(db, auth, c.req.raw.headers),
    }),
  );

  // Stop unknown API requests here so they never get the frontend's HTML.
  app.all("/api/*", (c) => c.notFound());

  return app;
}
