import { Hono } from "hono";
import type { App } from "../../../../packages/auth";
import {
  voiceFilter,
  voiceUploadMeta,
  voiceReview,
  voiceDelete,
} from "../../../../packages/contracts/voice-contract";
import { os, requireUser } from "../../context";
import {
  getHistory,
  deleteAttempt,
  evaluate,
  transcribe,
  speechRpc,
  SpeechError,
} from "./service";
export const speakingRouter = {
  history: os.speaking.history.handler(({ input, context }) =>
    speechRpc(() => getHistory(context.env, requireUser(context), input)),
  ),
  delete: os.speaking.delete.handler(({ input, context }) =>
    speechRpc(() => deleteAttempt(context.env, requireUser(context), input)),
  ),
  evaluate: os.speaking.evaluate.handler(({ input, context }) =>
    speechRpc(() => evaluate(context.env, requireUser(context), input)),
  ),
  transcribe: os.speaking.transcribe.handler(({ input, context }) =>
    speechRpc(() =>
      transcribe(context.env, requireUser(context), input, () =>
        input.audio.arrayBuffer(),
      ),
    ),
  ),
};
export const speakingHttp = new Hono<App>();
speakingHttp.onError((e, c) => {
  if (e instanceof SpeechError)
    return c.json(
      { error: e.message, ...(e.retry ? { retry: true } : {}) },
      e.status,
    );
  throw e;
});
speakingHttp.use("*", async (c, next) => {
  if (!c.get("user")) return c.json({ error: "请先登录云端档案" }, 401);
  await next();
});
speakingHttp.get("/history", async (c) => {
  const input = voiceFilter.safeParse(c.req.query());
  if (!input.success) return c.json({ error: "请确认档案" }, 403);
  return c.json(await getHistory(c.env, c.get("user")!, input.data));
});
speakingHttp.post("/delete", async (c) => {
  const input = voiceDelete.safeParse(await c.req.json().catch(() => null));
  if (!input.success) return c.json({ error: "档案不匹配" }, 403);
  return c.json(await deleteAttempt(c.env, c.get("user")!, input.data));
});
speakingHttp.post("/evaluate", async (c) => {
  const input = voiceReview.safeParse(await c.req.json().catch(() => null));
  if (!input.success) return c.json({ error: "请检查转写内容与登录状态" }, 400);
  return c.json(await evaluate(c.env, c.get("user")!, input.data));
});
speakingHttp.post("/transcribe", async (c) => {
  const input = voiceUploadMeta.safeParse(c.req.query());
  if (!input.success) return c.json({ error: "档案或题目信息无效" }, 400);
  return c.json(
    await transcribe(c.env, c.get("user")!, input.data, () =>
      c.req.arrayBuffer(),
    ),
  );
});
