import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { join } from "node:path";

import { openDatabase } from "#db";

openDatabase(process.env.DATABASE_PATH ?? "data/pos.sqlite");

const app = new Hono();

app.get("/api/health", (c) => c.json({ ok: true }));

// Vite serves the frontend in development. Otherwise Hono serves the built app.
if (process.env.NODE_ENV !== "development") {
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

const hostname = process.env.HOST ?? "localhost";
const port = Number(process.env.PORT ?? 3001);

serve({ fetch: app.fetch, hostname, port }, () => {
  console.log(`Point of Sale API listening at http://${hostname}:${port}`);
});
