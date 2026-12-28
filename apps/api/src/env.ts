import { z } from "zod";

export const isDevelopment = process.env.NODE_ENV === "development";

// Lets the app run in development with no setup. Everywhere else these must be set.
const developmentDefaults = {
  BETTER_AUTH_URL: "http://localhost:5173",
  BETTER_AUTH_SECRET: "development-only-secret-never-use-in-production",
};

const envSchema = z.object({
  HOST: z.string().default("localhost"),
  PORT: z.coerce.number().int().positive().default(3001),
  DATABASE_PATH: z.string().default("data/pos.sqlite"),

  // The address people open in the browser. Sign-in requests from other sites are refused.
  BETTER_AUTH_URL: z.url(),

  // Signs login cookies.
  BETTER_AUTH_SECRET: z.string().min(1),
});

// The app stops at startup if a setting is missing or invalid.
export const env = envSchema.parse(
  isDevelopment ? { ...developmentDefaults, ...process.env } : process.env,
);
