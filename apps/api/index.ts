import { bank } from "./bank";
import type {
  D1Database,
  ScheduledController,
} from "@cloudflare/workers-types";
import { speaking, maxAudio } from "./speaking";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { implement, ORPCError } from "@orpc/server";
import { RPCHandler } from "@orpc/server/fetch";
import { z } from "zod";
import {
  contract,
  type Entry,
  type Identity,
} from "../../packages/contracts/contracts";
import { apply, type Change, type Study } from "../../packages/contracts/study";
import { auth, type Env, type App } from "../../packages/auth/index";
import { plan, statements } from "../../packages/contracts/bank";
import { studyQuestionBatchSize } from "../../packages/contracts/study-read";
import { reconcile } from "../../packages/contracts/study";
import {
  latest,
  library,
  studyManifest,
  studyIndex,
  studyQuestions,
} from "./library";
const app = new Hono<App>();
app.onError((err, c) => {
  console.error("api", err.name);
  return c.json({ error: "服务暂不可用，请稍后重试" }, 503);
});
app.use("/api/*", async (c, next) => {
  c.header("Cache-Control", "private, no-store");
  c.header("X-Content-Type-Options", "nosniff");
  const origin = c.req.header("origin");
  if (
    c.req.method !== "GET" &&
    ((!c.req.path.startsWith("/api/bank/v1/") &&
      !c.req.path.startsWith("/api/auth/") &&
      c.req.header("x-bytey") !== "3") ||
      (origin && origin !== c.env.BETTER_AUTH_URL))
  )
    return c.json({ error: "来源校验失败" }, 403);
  await next();
});
app.get("/api/health", async (c) =>
  c.json({
    version: 3,
    revision: await latest(c.env.DB),
    questions: await c.env.DB.prepare(
      "SELECT total FROM releases ORDER BY id DESC LIMIT 1",
    ).first("total"),
  }),
);
app.get("/api/catalog", async (c) => {
  const revision = await latest(c.env.DB);
  if (!revision) return c.json({ error: "题库初始化中" }, 503);
  const etag = '"catalog-' + revision + '"';
  c.header("Cache-Control", "public, no-cache");
  c.header("ETag", etag);
  return c.req.header("if-none-match") === etag
    ? c.body(null, 304)
    : c.json({ revision });
});
app.get("/api/library", async (c) => {
  const rev = Number(c.req.query("release") || (await latest(c.env.DB)));
  if (!Number.isSafeInteger(rev) || rev < 1 || rev > (await latest(c.env.DB)))
    return c.json({ error: "未知题库版本" }, 404);
  const etag = '"library-v3-' + rev + '"';
  c.header(
    "Cache-Control",
    c.req.query("release")
      ? "public, max-age=86400, immutable"
      : "public, no-cache",
  );
  c.header("ETag", etag);
  if (c.req.header("if-none-match") === etag) return c.body(null, 304);
  return c.json(await library(c.env.DB, rev));
});
// Public read endpoints are deliberately before auth/session middleware.
app.get("/api/study/manifest", async (c) => {
  const rev = await latest(c.env.DB);
  if (!rev) return c.json({ error: "题库初始化中" }, 503);
  const etag = '"study-manifest-' + rev + '"';
  c.header("Cache-Control", "public, no-cache");
  c.header("ETag", etag);
  if (c.req.header("if-none-match") === etag) return c.body(null, 304);
  return c.json(await studyManifest(c.env.DB, rev));
});
app.get("/api/study/index", async (c) => {
  const rev = Number(c.req.query("release"));
  if (!Number.isSafeInteger(rev) || rev < 1)
    return c.json({ error: "未知题库版本" }, 404);
  const index = await studyIndex(c.env.DB, rev);
  if (!index.items.length) return c.json({ error: "未知题库版本" }, 404);
  c.header("Cache-Control", "public, max-age=86400, immutable");
  return c.json(index);
});
app.get("/api/study/questions", async (c) => {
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
  const result = await studyQuestions(c.env.DB, rev, ids);
  if (result.items.length !== ids.length)
    return c.json({ error: "该版本的题目不存在" }, 404);
  c.header("Cache-Control", "public, max-age=86400, immutable");
  return c.json(result);
});
app.use("/api/*", (c, next) =>
  bodyLimit({
    maxSize:
      c.req.path === "/api/speaking/transcribe"
        ? maxAudio
        : c.req.path === "/api/bank/v1/preview"
          ? 1600000
          : 320000,
    onError: (c) => c.json({ error: "数据过大" }, 413),
  })(c, next),
);
app.on(
  "POST",
  ["/api/auth/sign-up/email", "/api/auth/sign-in/email", "/api/auth/sign-out"],
  async (c) => {
    const ip = c.req.header("cf-connecting-ip") || "local";
    if (
      c.env.AUTH_LIMIT &&
      c.req.method === "POST" &&
      !(await c.env.AUTH_LIMIT.limit({ key: ip })).success
    )
      return c.json({ error: "请稍后重试" }, 429);
    return auth(c.env).handler(c.req.raw);
  },
);
app.use("/api/*", async (c, next) => {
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
app.route("/api/bank", bank);
app.route("/api/speaking", speaking);
app.get("/api/session", (c) => c.json(c.get("user")));
app.post("/api/owner", async (c) => {
  const user = c.get("user"),
    code = (await c.req.json<{ code?: string }>().catch(() => null))?.code;
  if (!user || typeof code !== "string" || !/^[0-9a-f]{48}$/.test(code))
    return c.json({ error: "请先登录并填写有效的授权码" }, 403);
  const db = c.env.DB;
  const [r] = await db.batch([
    db
      .prepare(
        "UPDATE members SET role='admin' WHERE id=? AND EXISTS(SELECT 1 FROM owner_setup WHERE code=?)",
      )
      .bind(user.id, code),
    db.prepare("UPDATE owner_setup SET code=NULL WHERE code=?").bind(code),
  ]);
  return r.meta.changes
    ? c.json({ ok: true })
    : c.json({ error: "授权码无效或已使用" }, 403);
});

const os = implement(contract).$context<{ db: D1Database; user: Identity }>();
const deny = () => {
  throw new ORPCError("FORBIDDEN");
};
const bad = () => {
  throw new ORPCError("BAD_REQUEST");
};
const handler = new RPCHandler({
  sync: os.sync.handler(async ({ input, context: { db, user } }) => {
    if (input.member !== user.id) deny();
    const events = input.events as Change[];
    // Optimistic concurrency. A second writer advancing the same revision fails
    // the unique insert and the entire D1 batch is rolled back.
    const snapshot = db
      .prepare("SELECT progress,rev FROM members WHERE id=?")
      .bind(user.id);
    const duplicates = db
      .prepare(
        "SELECT event FROM journal WHERE member=? AND event IN (SELECT value FROM json_each(?))",
      )
      .bind(user.id, JSON.stringify(events.map((e) => e.key)));
    // Keep the progress snapshot and replay check on the same D1 transaction.
    const [progress, known] = await db.batch(
      events.length ? [snapshot, duplicates] : [snapshot],
    );
    const current = progress.results[0] as
      { progress: string; rev: number } | undefined;
    if (!current) return deny();
    const revision = await latest(db);
    const course = JSON.parse(
      (await db
        .prepare("SELECT course FROM releases WHERE id=?")
        .bind(revision)
        .first<string>("course"))!,
    );
    const epochs = Object.fromEntries(
      (
        await db
          .prepare(
            "SELECT i.qid,q.epoch FROM release_items i JOIN questions q ON q.id=i.qid AND q.version=i.version WHERE i.release=?",
          )
          .bind(revision)
          .all<{ qid: string; epoch: number }>()
      ).results.map((x) => [x.qid, x.epoch]),
    );
    let p: Study = reconcile(
      JSON.parse(current.progress),
      epochs,
      course.units.length,
    );
    if (!events.length) return { p, rev: current.rev };
    const seen = new Set(
      (known.results as { event: string }[]).map((x) => x.event),
    );
    const pending = events.filter((e) => {
      if (seen.has(e.key)) return false;
      seen.add(e.key);
      return true;
    });
    if (!pending.length) return { p, rev: current.rev };
    const answers = pending.filter((e) => e.kind === "answer");
    const lookup = answers.length
      ? await db
          .prepare(
            "SELECT q.id,q.version,q.epoch,json_extract(q.payload,'$.options') opts FROM questions q JOIN json_each(?) j ON q.id=json_extract(j.value,'$.id') AND q.version=json_extract(j.value,'$.version')",
          )
          .bind(JSON.stringify(answers))
          .all<{
            id: string;
            version: number;
            epoch: number;
            opts: string | null;
          }>()
      : null;
    const inserts: ReturnType<D1Database["prepare"]>[] = [];
    for (const e of pending) {
      e.at = Math.min(Date.now(), e.at);
      let epoch = 1;
      if (e.kind === "answer") {
        const row = lookup?.results.find(
          (x) => x.id === e.id && x.version === e.version,
        );
        if (!row) return bad();
        epoch = row.epoch;
        if (e.oral) e.choice = -1;
        else {
          if (
            !row.opts ||
            e.choice < 0 ||
            e.choice >= JSON.parse(row.opts).length
          )
            return bad();
          e.ok = e.choice === 0;
        }
      }
      if (e.kind === "bonus") {
        const required = course.units[e.value]?.lessons
          .slice(0, 3)
          .flatMap((l) => l.ids);
        if (!required?.length || !required.every((id) => p.done.includes(id)))
          return bad();
      }
      if (e.kind === "unit" && !course.units[e.value]) return bad();
      if (e.kind === "save" && !epochs[e.id]) return bad();
      if (e.kind !== "answer" || epoch === epochs[e.id]) p = apply(p, e, epoch);
      inserts.push(
        db
          .prepare(
            "INSERT INTO journal(member,event,stamp,kind,qid,data) VALUES(?,?,?,?,?,?)",
          )
          .bind(
            user.id,
            e.key,
            e.at,
            e.kind,
            "id" in e ? e.id : null,
            JSON.stringify(e),
          ),
      );
    }
    const rev = current.rev + 1;
    try {
      await db.batch([
        db
          .prepare("INSERT INTO revisions(member,rev) VALUES (?,?)")
          .bind(user.id, rev),
        ...inserts,
        db
          .prepare("UPDATE members SET progress=?,rev=? WHERE id=?")
          .bind(JSON.stringify(p), rev, user.id),
      ]);
    } catch (err) {
      if (String(err).includes("UNIQUE")) throw new ORPCError("CONFLICT");
      throw err;
    }
    return { p, rev };
  }),
  history: os.history.handler(async ({ input, context: { user, db } }) => {
    if (input.member !== user.id) deny();
    const r = await db
      .prepare(
        "SELECT data FROM journal WHERE member=? AND kind='answer' ORDER BY stamp DESC LIMIT 30",
      )
      .bind(user.id)
      .all<{ data: string }>();
    return r.results.map((x) => JSON.parse(x.data) as Change);
  }),
  admin: {
    overview: os.admin.overview.handler(async ({ context: { user, db } }) => {
      if (user.role !== "admin") return deny();
      return (await db
        .prepare(
          "SELECT (SELECT count(*) FROM members) users,(SELECT count(*) FROM journal) events,(SELECT count(*) FROM questions) versions",
        )
        .first<{ users: number; events: number; versions: number }>())!;
    }),
    publish: os.admin.publish.handler(
      async ({ input, context: { user, db } }) => {
        if (user.role !== "admin") return deny();
        const { q, slot, version, base, reset } = input;
        const current = await library(db, await latest(db));
        if (base !== current.revision) throw new ORPCError("CONFLICT");
        const { units, priority, phrases } = structuredClone(current);
        const lessons = units.flatMap((u) => u.lessons);
        if (!lessons[slot]) return bad();
        if (!lessons[slot].ids.includes(q.id)) {
          for (const l of lessons) l.ids = l.ids.filter((id) => id !== q.id);
          lessons[slot].ids.push(q.id);
        }
        const { id, ...set } = q;
        try {
          const p = plan(current, {
            base,
            reason: "Admin " + id,
            course: { units, priority, phrases },
            changes: [
              {
                id,
                version,
                impact: reset ? "major" : "minor",
                set: { ...set, options: q.options ?? null },
              },
            ],
          });
          await db.batch(
            statements(p, user.id).map((s) =>
              db.prepare(s.sql).bind(...s.params),
            ),
          );
        } catch (e) {
          if (/UNIQUE|stale/.test(String(e))) throw new ORPCError("CONFLICT");
          return bad();
        }
        return { version: base + 1 };
      },
    ),
  },
});
app.all("/api/rpc/*", async (c) => {
  const user = c.get("user");
  if (!user) return c.json({ error: "请重新登录" }, 401);
  const { response } = await handler.handle(c.req.raw, {
    prefix: "/api/rpc",
    context: { db: c.env.DB, user },
  });
  return response ?? c.json({ error: "未找到接口" }, 404);
});
app.notFound((c) => c.json({ error: "未找到接口" }, 404));
export default {
  fetch: app.fetch,
  async scheduled(_event: ScheduledController, env: Env) {
    const now = Date.now();
    await env.DB.batch([
      env.DB.prepare("DELETE FROM speaking_usage WHERE started<?").bind(
        now - 7 * 86400000,
      ),
      env.DB.prepare("DELETE FROM bank_previews WHERE expires<=?").bind(now),
      env.DB.prepare("DELETE FROM session WHERE expiresAt<=?").bind(now),
      env.DB.prepare("DELETE FROM drafts WHERE created<(?/1000)-86400").bind(
        now,
      ),
    ]);
  },
};
