import { cpSync, rmSync } from "node:fs";
import { build } from "rolldown";

const outputDirectory = "../../dist";

await build({
  input: "src/server.ts",
  platform: "node",
  output: { format: "esm", file: `${outputDirectory}/server.mjs` },
});

const migrations = `${outputDirectory}/migrations`;
rmSync(migrations, { recursive: true, force: true });
cpSync("src/db/migrations", migrations, { recursive: true });
