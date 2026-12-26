import type { Ai, D1Database, RateLimit } from "@cloudflare/workers-types";
import type { Context } from "hono";
import { setCookie } from "hono/cookie";
import { drizzle } from "drizzle-orm/d1";
import { sessions } from "./schema";
import type { Identity } from "../shared/contracts";
import type { Study } from "../shared/study";
export type Env = {
  DB: D1Database;
  AI?: Ai;
  AUTH_LIMIT: RateLimit;
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
};
export type App = { Bindings: Env; Variables: { user: Identity | null } };
const hex = (a: Uint8Array) =>
  Array.from(a, (x) => x.toString(16).padStart(2, "0")).join("");
export const digest = async (s: string) =>
  hex(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)),
    ),
  );
const days = 30 * 86400;
export const cookie = "bytey_session";

export async function issue(c: Context<App>, member: string) {
  const db = drizzle(c.env.DB);
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  await db.insert(sessions).values({
    digest: await digest(token),
    member,
    expires: Date.now() + days * 1000,
  });
  setCookie(c, cookie, token, {
    httpOnly: true,
    sameSite: "Lax",
    path: "/",
    secure: c.req.url.startsWith("https:"),
    maxAge: days,
  });
}
export function normalize(p: Study) {
  p.done = [...new Set(p.done)].filter((id) => !p.wrong.includes(id));
  p.saved = [...new Set(p.saved)];
  p.wrong = [...new Set(p.wrong)];
  p.claimed = [...new Set(p.claimed)];
  return p;
}
