import { Hono } from "hono";
import { createMiddleware } from "hono/factory";
import { ORPCError } from "@orpc/server";
import {
  auth,
  providerStatus,
  type App,
  type SocialProvider,
} from "../../../../packages/auth";
import type { Identity } from "../../../../packages/contracts/contracts";
import { os, requireUser } from "../../context";
import { claimOwner } from "./service";
export const accountRouter = {
  session: os.account.session.handler(({ context }) => context.user),
  providers: os.account.providers.handler(({ context }) =>
    providerStatus(context.env, context.origin),
  ),
  claimOwner: os.account.claimOwner.handler(async ({ input, context }) => {
    const user = requireUser(context);
    if (!(await claimOwner(context.db, user, input.code)))
      throw new ORPCError("FORBIDDEN", { message: "授权码无效或已使用" });
    return { ok: true };
  }),
};
export const authHttp = new Hono<App>();
async function allowedAttempt(c: import("hono").Context<App>) {
  if (!c.env.AUTH_LIMIT) return true;
  return (
    await c.env.AUTH_LIMIT.limit({
      key: c.req.header("cf-connecting-ip") || "local",
    })
  ).success;
}
authHttp.post("/sign-in/social", async (c) => {
  const body = await c.req.json<{ provider?: unknown }>().catch(() => null);
  const provider = body?.provider as SocialProvider;
  if (provider !== "github" && provider !== "google")
    return c.json({ error: "不支持此登录方式" }, 400);
  if (!providerStatus(c.env, new URL(c.req.url).origin)[provider])
    return c.json({ error: "此登录方式暂不可用" }, 404);
  if (!(await allowedAttempt(c))) return c.json({ error: "请稍后重试" }, 429);
  // Do not let a caller supply scopes, ID tokens, or arbitrary redirect targets.
  const headers = new Headers(c.req.raw.headers);
  headers.delete("content-length");
  headers.set("content-type", "application/json");
  return auth(c.env, c.req.raw).handler(
    new Request(c.req.url, {
      method: "POST",
      headers,
      body: JSON.stringify({
        provider,
        callbackURL: new URL("/", c.req.url).href,
        errorCallbackURL: new URL("/?authError=1", c.req.url).href,
        disableRedirect: true,
      }),
    }),
  );
});
authHttp.get("/callback/:provider", async (c) => {
  const provider = c.req.param("provider") as SocialProvider;
  if (
    (provider !== "github" && provider !== "google") ||
    !providerStatus(c.env, new URL(c.req.url).origin)[provider]
  )
    return c.json({ error: "此登录方式暂不可用" }, 404);
  if (!(await allowedAttempt(c))) return c.json({ error: "请稍后重试" }, 429);
  return auth(c.env, c.req.raw).handler(c.req.raw);
});
authHttp.get("/callback/:provider/oauth-proxy", async (c) => {
  const provider = c.req.param("provider") as SocialProvider;
  if ((provider !== "github" && provider !== "google") || !providerStatus(c.env, new URL(c.req.url).origin)[provider])
    return c.json({ error: "此登录方式暂不可用" }, 404);
  if (!(await allowedAttempt(c))) return c.json({ error: "请稍后重试" }, 429);
  const response = await auth(c.env, c.req.raw).handler(c.req.raw);
  const headers = new Headers(response.headers);
  headers.set("Referrer-Policy", "no-referrer");
  headers.set("Cache-Control", "private, no-store");
  return new Response(response.body, { status: response.status, headers });
});
authHttp.on(
  "POST",
  ["/sign-up/email", "/sign-in/email", "/sign-out"],
  async (c) => {
    if (!(await allowedAttempt(c))) return c.json({ error: "请稍后重试" }, 429);
    return auth(c.env, c.req.raw).handler(c.req.raw);
  },
);
export const resolveSession = createMiddleware<App>(async (c, next) => {
  c.set("user", null);
  if (c.req.header("cookie")) {
    const headers = new Headers(c.req.raw.headers);
    headers.set("host", new URL(c.req.url).host);
    headers.delete("x-forwarded-host");
    headers.delete("x-forwarded-proto");
    const session = await auth(c.env, c.req.raw).api.getSession({ headers });
    if (session) {
      const role = await c.env.DB.prepare("SELECT role FROM members WHERE id=?")
        .bind(session.user.id)
        .first<Identity["role"]>("role");
      if (role)
        c.set("user", { id: session.user.id, name: session.user.name, role });
    }
  }
  await next();
});
export const legacyAccountHttp = new Hono<App>();
legacyAccountHttp.get("/session", (c) => c.json(c.get("user")));
legacyAccountHttp.post("/owner", async (c) => {
  const user = c.get("user"),
    code = (await c.req.json<{ code?: string }>().catch(() => null))?.code;
  if (!user || typeof code !== "string" || !/^[0-9a-f]{48}$/.test(code))
    return c.json({ error: "请先登录并填写有效的授权码" }, 403);
  return (await claimOwner(c.env.DB, user, code))
    ? c.json({ ok: true })
    : c.json({ error: "授权码无效或已使用" }, 403);
});
