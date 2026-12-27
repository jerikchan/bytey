import { betterAuth } from "better-auth/minimal";
import { oAuthProxy } from "better-auth/plugins";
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
  AUTH_ALLOWED_ORIGINS?: string;
  BETTER_AUTH_SECRET: string;
  SOCIAL_AUTH_ENABLED?: string;
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
};
export type App = { Bindings: Env; Variables: { user: Identity | null } };
// The staging runtime has no enable flag; credentials alone never enable OAuth.
export type SocialProvider = "github" | "google";
export function trustedOrigins(env: Env) {
  return [...new Set([env.BETTER_AUTH_URL, ...(env.AUTH_ALLOWED_ORIGINS ?? "").split(",").map(v => v.trim()).filter(Boolean)].map(v => new URL(v).origin))];
}
export function providerStatus(env: Env, origin = env.BETTER_AUTH_URL) {
  const enabled = env.SOCIAL_AUTH_ENABLED === "true";
  return {
    github:
      enabled &&
      trustedOrigins(env).includes(origin) &&
      !!env.GITHUB_CLIENT_ID?.trim() &&
      !!env.GITHUB_CLIENT_SECRET?.trim(),
    google:
      enabled &&
      trustedOrigins(env).includes(origin) &&
      !!env.GOOGLE_CLIENT_ID?.trim() &&
      !!env.GOOGLE_CLIENT_SECRET?.trim(),
  };
}
export function auth(env: Env, request: Request) {
  const origin = new URL(request.url).origin;
  const origins = trustedOrigins(env);
  if (!origins.includes(origin)) throw new Error("Untrusted auth host");
  const status = providerStatus(env, origin);
  return betterAuth({
    appName: "Bytey",
    baseURL: {
      allowedHosts: [new URL(origin).host],
      protocol: new URL(origin).protocol === "https:" ? "https" : "http",
    },
    trustedOrigins: origins,
    plugins: [oAuthProxy({ productionURL: env.BETTER_AUTH_URL, currentURL: origin })],
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(drizzle(env.DB, { schema }), {
      provider: "sqlite",
      schema,
      transaction: false,
    }),
    advanced: { database: { generateId: () => crypto.randomUUID() } },
    socialProviders: {
      ...(status.github
        ? {
            github: {
              clientId: env.GITHUB_CLIENT_ID!,
              clientSecret: env.GITHUB_CLIENT_SECRET!,
            },
          }
        : {}),
      ...(status.google
        ? {
            google: {
              clientId: env.GOOGLE_CLIENT_ID!,
              clientSecret: env.GOOGLE_CLIENT_SECRET!,
            },
          }
        : {}),
    },
    // The app does not use provider API tokens; protect stored credentials.
    account: { encryptOAuthTokens: true },
    emailAndPassword: { enabled: true, minPasswordLength: 10 },
    telemetry: { enabled: false },
  });
}
