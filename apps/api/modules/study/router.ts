import { implement, ORPCError } from "@orpc/server";
import { RPCHandler } from "@orpc/server/fetch";
import { Hono } from "hono";
import type { App, Env } from "../../../../packages/auth";
import { publicContract } from "../../../../packages/contracts/public-contract";
import {
  latest,
  library,
  studyManifest,
  studyIndex,
  studyQuestions,
  studySnapshot,
} from "./repository";
import { studyQuestionBatchSize } from "../../../../packages/contracts/study-read";
type PublicContext = { db: Env["DB"]; cache: { etag?: string } };
const p = implement(publicContract).$context<PublicContext>();
// GET uses weak comparison: Cloudflare's compression can weaken a strong ETag.
function matchesEtag(header: string | undefined, etag: string) {
  return (header || "").split(",").some((value) => {
    const tag = value.trim();
    return tag === "*" || tag.replace(/^W\//, "") === etag.replace(/^W\//, "");
  });
}
async function head(db: Env["DB"]) {
  const rev = await latest(db);
  if (!rev)
    throw new ORPCError("SERVICE_UNAVAILABLE", { message: "题库初始化中" });
  return rev;
}
async function index(db: Env["DB"], release: number) {
  const data = await studyIndex(db, release);
  if (!data.items.length)
    throw new ORPCError("NOT_FOUND", { message: "未知题库版本" });
  return data;
}
async function questions(db: Env["DB"], release: number, ids: string[]) {
  const data = await studyQuestions(db, release, ids);
  if (data.items.length !== ids.length)
    throw new ORPCError("NOT_FOUND", { message: "该版本的题目不存在" });
  return data;
}
const rpc = new RPCHandler({
  study: {
    catalog: p.study.catalog.handler(async ({ context }) => {
      const revision = await head(context.db);
      context.cache.etag = '"rpc-catalog-' + revision + '"';
      return { revision };
    }),
    snapshot: p.study.snapshot.handler(async ({ input, context }) => {
      const revision = input.release ?? (await head(context.db));
      const data = await studySnapshot(context.db, revision);
      if (!data) throw new ORPCError("NOT_FOUND", { message: "未知题库版本" });
      if (input.release === undefined)
        context.cache.etag = '"rpc-snapshot-v1-' + revision + '"';
      return data;
    }),
    manifest: p.study.manifest.handler(async ({ context }) => {
      const revision = await head(context.db);
      context.cache.etag = '"rpc-manifest-' + revision + '"';
      const data = await studyManifest(context.db, revision);
      if (!data) throw new ORPCError("SERVICE_UNAVAILABLE");
      return data;
    }),
    index: p.study.index.handler(({ input, context }) =>
      index(context.db, input.release),
    ),
    questions: p.study.questions.handler(({ input, context }) =>
      questions(context.db, input.release, input.ids),
    ),
  },
});
export const publicStudyHttp = new Hono<App>();
// Public oRPC GET transport. No auth lookup, no cookies, public immutable
// versioned results. The protocol envelope uses a separate URL from legacy REST.
publicStudyHttp.get("/public-rpc/*", async (c) => {
  const cache: PublicContext["cache"] = {};
  const { response } = await rpc.handle(c.req.raw, {
    prefix: "/api/public-rpc",
    context: { db: c.env.DB, cache },
  });
  if (!response) return c.json({ error: "未找到接口" }, 404);
  const headers = new Headers(response.headers);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Cache-Control", "private, no-store");
  if (response.ok) {
    if (cache.etag) {
      headers.set("Cache-Control", "public, no-cache");
      headers.set("ETag", cache.etag);
      if (matchesEtag(c.req.header("if-none-match"), cache.etag))
        return new Response(null, { status: 304, headers });
    } else headers.set("Cache-Control", "public, max-age=86400, immutable");
  }
  return new Response(response.body, { status: response.status, headers });
});
publicStudyHttp.all("/public-rpc/*", (c) =>
  c.json({ error: "仅支持 GET" }, 405),
);
// Old deployed web clients and scripts keep their original HTTP response shapes.
publicStudyHttp.get("/health", async (c) =>
  c.json({
    version: 3,
    revision: await latest(c.env.DB),
    questions: await c.env.DB.prepare(
      "SELECT total FROM releases ORDER BY id DESC LIMIT 1",
    ).first("total"),
  }),
);
publicStudyHttp.get("/catalog", async (c) => {
  const revision = await latest(c.env.DB);
  if (!revision) return c.json({ error: "题库初始化中" }, 503);
  const etag = '"catalog-' + revision + '"';
  c.header("Cache-Control", "public, no-cache");
  c.header("ETag", etag);
  return matchesEtag(c.req.header("if-none-match"), etag)
    ? c.body(null, 304)
    : c.json({ revision });
});
publicStudyHttp.get("/library", async (c) => {
  const release = Number(c.req.query("release") || (await latest(c.env.DB)));
  if (
    !Number.isSafeInteger(release) ||
    release < 1 ||
    release > (await latest(c.env.DB))
  )
    return c.json({ error: "未知题库版本" }, 404);
  const etag = '"library-v3-' + release + '"';
  c.header(
    "Cache-Control",
    c.req.query("release")
      ? "public, max-age=86400, immutable"
      : "public, no-cache",
  );
  c.header("ETag", etag);
  return matchesEtag(c.req.header("if-none-match"), etag)
    ? c.body(null, 304)
    : c.json(await library(c.env.DB, release));
});
publicStudyHttp.get("/study/manifest", async (c) => {
  const rev = await latest(c.env.DB);
  if (!rev) return c.json({ error: "题库初始化中" }, 503);
  const etag = '"study-manifest-' + rev + '"';
  c.header("Cache-Control", "public, no-cache");
  c.header("ETag", etag);
  return matchesEtag(c.req.header("if-none-match"), etag)
    ? c.body(null, 304)
    : c.json(await studyManifest(c.env.DB, rev));
});
publicStudyHttp.get("/study/index", async (c) => {
  const rev = Number(c.req.query("release"));
  if (!Number.isSafeInteger(rev) || rev < 1)
    return c.json({ error: "未知题库版本" }, 404);
  try {
    const data = await index(c.env.DB, rev);
    c.header("Cache-Control", "public, max-age=86400, immutable");
    return c.json(data);
  } catch (e) {
    if (e instanceof ORPCError && e.code === "NOT_FOUND")
      return c.json({ error: e.message }, 404);
    throw e;
  }
});
publicStudyHttp.get("/study/questions", async (c) => {
  const rev = Number(c.req.query("release"));
  if (!Number.isSafeInteger(rev) || rev < 1)
    return c.json({ error: "未知题库版本" }, 404);
  const ids = (c.req.query("ids") || "").split(",");
  if (
    ids.length > studyQuestionBatchSize ||
    new Set(ids).size !== ids.length ||
    ids.some((id) => !/^[A-Z][A-Z0-9-]{1,23}$/.test(id))
  )
    return c.json({ error: "题号无效或超出批量限制" }, 400);
  try {
    const data = await questions(c.env.DB, rev, ids);
    c.header("Cache-Control", "public, max-age=86400, immutable");
    return c.json(data);
  } catch (e) {
    if (e instanceof ORPCError && e.code === "NOT_FOUND")
      return c.json({ error: e.message }, 404);
    throw e;
  }
});
