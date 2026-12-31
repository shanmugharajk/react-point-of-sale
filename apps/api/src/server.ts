import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import type { Context } from "hono";
import { join } from "node:path";

import { createApp } from "#app.ts";
import { createAuth } from "#auth/better-auth.ts";
import { openDatabase } from "#db/database.ts";
import { env, isDevelopment } from "#env.ts";

const db = openDatabase();
const app = createApp(db, createAuth(db));

// In development, Vite serves the web app instead.
if (!isDevelopment) {
  const root = join(import.meta.dirname, "public");

  // 1. Built JS, CSS and fonts. Their names change when they do, so browsers keep them for a year.
  app.get(
    "/assets/*",
    serveStatic({
      root,
      onFound: (_path, c) => c.header("Cache-Control", "public, max-age=31536000, immutable"),
    }),
    (c) => c.notFound(),
  );

  // 2. Files that keep their name, like /store.svg. If the file doesn't exist, step 3 answers.
  app.get("*", serveStatic({ root, onFound: checkForUpdates }));

  // 3. Pages, like /customers. Always sends index.html, and TanStack Router shows the right page.
  app.get("*", serveStatic({ root, path: "index.html", onFound: checkForUpdates }));
}

// Makes browsers ask for a newer version each time, so nobody gets an old page after an update.
function checkForUpdates(_path: string, c: Context) {
  c.header("Cache-Control", "no-cache");
}

serve({ fetch: app.fetch, hostname: env.HOST, port: env.PORT }, () => {
  console.log(`Point of Sale API listening at http://${env.HOST}:${env.PORT}`);
});
