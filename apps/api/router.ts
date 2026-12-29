import { Hono } from "hono";
import { RPCHandler } from "@orpc/server/fetch";
import type { App } from "../../packages/auth";
import type { RpcContext } from "./context";
import {
  requestGuard,
  limit,
  audioLimit,
  rawAudioLimit,
  previewLimit,
} from "./middleware/http";
import { publicStudyHttp } from "./modules/study/router";
import {
  authHttp,
  legacyAccountHttp,
  resolveSession,
  accountRouter,
} from "./modules/account/router";
import { progressRouter } from "./modules/progress/router";
import { adminRouter } from "./modules/admin/router";
import { bank } from "./modules/bank/http";
import { speakingHttp, speakingRouter } from "./modules/speaking/router";
import { reviewAnswer } from "./modules/quiz/review";
const app = new Hono<App>();
app.onError((err, c) => {
  console.error("api", err.name);
  return c.json({ error: "服务暂不可用，请稍后重试" }, 503);
});
app.use("/api/*", requestGuard);
app.route("/api", publicStudyHttp);
app.use("/api/*", (c, next) => {
  const path = c.req.path;
  return (
    path === "/api/rpc/speaking/transcribe"
      ? audioLimit
      : path === "/api/speaking/transcribe"
        ? rawAudioLimit
        : path === "/api/bank/v1/preview"
          ? previewLimit
          : limit
  )(c, next);
});
app.route("/api/auth", authHttp);
app.use("/api/*", resolveSession);
app.route("/api/bank", bank);
app.route("/api/speaking", speakingHttp);
app.route("/api", legacyAccountHttp);
const handler = new RPCHandler<RpcContext>({
  ...progressRouter,
  reviewAnswer,
  account: accountRouter,
  admin: adminRouter,
  speaking: speakingRouter,
});
app.all("/api/rpc/*", async (c) => {
  const { response } = await handler.handle(c.req.raw, {
    prefix: "/api/rpc",
    context: {
      db: c.env.DB,
      env: c.env,
      origin: new URL(c.req.url).origin,
      user: c.get("user"),
      hasBearer: !!c.req.header("authorization"),
    },
  });
  if (!response) return c.json({ error: "未找到接口" }, 404);
  const headers = new Headers(response.headers);
  headers.set("Cache-Control", "private, no-store");
  headers.set("X-Content-Type-Options", "nosniff");
  return new Response(response.body, { status: response.status, headers });
});
app.notFound((c) => c.json({ error: "未找到接口" }, 404));
export { app };
