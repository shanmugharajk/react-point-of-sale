import { z } from "zod";

export const isDevelopment = process.env.NODE_ENV === "development";

const secret = z.string().min(1);

// The app stops at startup if a setting is missing or invalid.
export const env = z
  .object({
    HOST: z.string().default("localhost"),
    PORT: z.coerce.number().int().positive().default(3001),
    DATABASE_PATH: z.string().default("data/pos.sqlite"),

    // The address people open in the browser. Sign-in requests from other sites are refused.
    BETTER_AUTH_URL: z.url().default("http://localhost:5173"),

    // Signs login cookies. Better Auth has a public default, which is safe only in development.
    BETTER_AUTH_SECRET: isDevelopment ? secret.optional() : secret,
  })
  .parse(process.env);
