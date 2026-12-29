import { join } from "node:path";

const apiFolder = join(import.meta.dirname, "../../api/");

// Fails the build if API code would end up in the browser. Importing its types is fine.
export const blockServerCode = {
  name: "block-server-code",
  load(file: string) {
    if (file.startsWith(apiFolder)) {
      throw new Error(
        `Import only types from the API. This would send its code to the browser: ${file}`,
      );
    }
  },
};
