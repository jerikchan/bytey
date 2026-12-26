import { betterAuth } from "better-auth/minimal";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { drizzle } from "drizzle-orm/d1";
import * as schema from "../database/schema";
import type { Ai, D1Database, RateLimit } from "@cloudflare/workers-types";
import type { Identity } from "../contracts/contracts";
export type Env = {
  DB: D1Database;
  AI?: Ai;
  AUTH_LIMIT: RateLimit;
  BETTER_AUTH_URL: string;
  BETTER_AUTH_SECRET: string;
};
export type App = { Bindings: Env; Variables: { user: Identity | null } };
export function auth(env: Env) {
  return betterAuth({
    appName: "Bytey",
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(drizzle(env.DB, { schema }), {
      provider: "sqlite",
      schema,
      transaction: false,
    }),
    advanced: { database: { generateId: () => crypto.randomUUID() } },
    emailAndPassword: { enabled: true, minPasswordLength: 10 },
    telemetry: { enabled: false },
  });
}
