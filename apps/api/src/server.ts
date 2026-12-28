import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { join } from "node:path";

const app = new Hono();

app.get("/api/health", (c) => c.json({ ok: true }));

if (process.env.NODE_ENV !== "development") {
  const webRoot = join(import.meta.dirname, "public");
  const serveIndex = serveStatic({ root: webRoot, path: "index.html" });

  app.all("/api/*", (c) => c.notFound());
  app.get("*", serveStatic({ root: webRoot }));

  // Let TanStack Router handle direct visits and reloads.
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
