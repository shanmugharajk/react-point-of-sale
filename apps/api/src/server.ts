import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { Hono } from "hono";
import { join } from "node:path";

import { createAuth } from "#auth/better-auth.ts";
import { openDatabase } from "#db/database.ts";
import { env, isDevelopment } from "#env.ts";
import { appRouter } from "#trpc/router.ts";
import { createContext } from "#trpc/trpc.ts";

const db = openDatabase();
const auth = createAuth(db);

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

// Vite serves the frontend in development. Otherwise Hono serves the built app.
if (!isDevelopment) {
  const webRoot = join(import.meta.dirname, "public");
  const serveIndex = serveStatic({ root: webRoot, path: "index.html" });

  // Stop unknown API requests here so they never get the frontend's HTML.
  app.all("/api/*", (c) => c.notFound());

  // Serve matching files before treating a URL as a page.
  app.get("*", serveStatic({ root: webRoot }));

  // For HTML requests like a reload of /customers, index.html starts TanStack Router.
  app.get("*", (c, next) => {
    if (c.req.header("Accept")?.includes("text/html")) {
      return serveIndex(c, next);
    }

    return next();
  });
}

serve({ fetch: app.fetch, hostname: env.HOST, port: env.PORT }, () => {
  console.log(`Point of Sale API listening at http://${env.HOST}:${env.PORT}`);
});
