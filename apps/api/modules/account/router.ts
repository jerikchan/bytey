import { Hono } from "hono";
import { createMiddleware } from "hono/factory";
import { ORPCError } from "@orpc/server";
import { auth, type App } from "../../../../packages/auth";
import type { Identity } from "../../../../packages/contracts/contracts";
import { os, requireUser } from "../../context";
import { claimOwner } from "./service";
export const accountRouter = {
  session: os.account.session.handler(({ context }) => context.user),
  claimOwner: os.account.claimOwner.handler(async ({ input, context }) => {
    const user = requireUser(context);
    if (!(await claimOwner(context.db, user, input.code)))
      throw new ORPCError("FORBIDDEN", { message: "授权码无效或已使用" });
    return { ok: true };
  }),
};
export const authHttp = new Hono<App>();
authHttp.on(
  "POST",
  ["/sign-up/email", "/sign-in/email", "/sign-out"],
  async (c) => {
    const ip = c.req.header("cf-connecting-ip") || "local";
    if (
      c.env.AUTH_LIMIT &&
      !(await c.env.AUTH_LIMIT.limit({ key: ip })).success
    )
      return c.json({ error: "请稍后重试" }, 429);
    return auth(c.env).handler(c.req.raw);
  },
);
export const resolveSession = createMiddleware<App>(async (c, next) => {
  c.set("user", null);
  if (c.req.header("cookie")) {
    const session = await auth(c.env).api.getSession({
      headers: c.req.raw.headers,
    });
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
