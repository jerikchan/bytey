import { createMiddleware } from "hono/factory";
import { trustedOrigins, type App } from "../../../packages/auth";
import { bodyLimit } from "hono/body-limit";
import { maxAudio } from "../../../packages/contracts/voice-contract";
export const requestGuard = createMiddleware<App>(async (c, next) => {
  c.header("Cache-Control", "private, no-store");
  c.header("X-Content-Type-Options", "nosniff");
  const origin = c.req.header("origin");
  const requestOrigin = new URL(c.req.url).origin;
  if (!trustedOrigins(c.env).includes(requestOrigin))
    return c.json({ error: "来源校验失败" }, 403);
  if (
    c.req.method !== "GET" &&
    ((!c.req.path.startsWith("/api/bank/v1/") &&
      !c.req.path.startsWith("/api/auth/") &&
      c.req.header("x-bytey") !== "3") ||
      (origin && origin !== requestOrigin))
  )
    return c.json({ error: "来源校验失败" }, 403);
  await next();
});
export const limit = bodyLimit({
  maxSize: 320000,
  onError: (c) => c.json({ error: "数据过大" }, 413),
});
export const audioLimit = bodyLimit({
  maxSize: maxAudio + 16384,
  onError: (c) => c.json({ error: "数据过大" }, 413),
});
export const rawAudioLimit = bodyLimit({
  maxSize: maxAudio,
  onError: (c) => c.json({ error: "数据过大" }, 413),
});
export const previewLimit = bodyLimit({
  maxSize: 1600000,
  onError: (c) => c.json({ error: "数据过大" }, 413),
});
