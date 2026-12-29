import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

import { blockServerCode } from "#vite-plugins/block-server-code";

export default defineConfig({
  plugins: [blockServerCode, tanstackRouter({ autoCodeSplitting: true }), react(), tailwindcss()],
  resolve: { tsconfigPaths: true },
  server: { proxy: { "/api": "http://localhost:3001" } },
  build: { outDir: "../../dist/public", emptyOutDir: true },
});
