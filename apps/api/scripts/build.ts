import { cpSync, rmSync } from "node:fs";
import { basename } from "node:path";
import { build } from "rolldown";

const outputDirectory = "../../dist";

for (const entry of ["src/server.ts", "scripts/create-admin.ts"]) {
  await build({
    input: entry,
    platform: "node",
    output: {
      format: "esm",
      codeSplitting: false,
      file: `${outputDirectory}/${basename(entry, ".ts")}.mjs`,
    },
  });
}

const migrations = `${outputDirectory}/migrations`;
rmSync(migrations, { recursive: true, force: true });
cpSync("src/db/migrations", migrations, { recursive: true });
