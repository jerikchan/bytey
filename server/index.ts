import type {
  D1Database,
  RateLimit,
  ScheduledController,
} from "@cloudflare/workers-types";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import { drizzle } from "drizzle-orm/d1";
import { and, eq, gt } from "drizzle-orm";
import { implement, ORPCError } from "@orpc/server";
import { RPCHandler } from "@orpc/server/fetch";
import { z } from "zod";
import {
  contract,
  legacy,
  credentials,
  type Entry,
  type Identity,
} from "../shared/contracts";
import { apply, type Change, type Study } from "../shared/study";
import { members, sessions } from "./schema";

type Env = { DB: D1Database; AUTH_LIMIT: RateLimit };
const app = new Hono<{ Bindings: Env; Variables: { user: Identity | null } }>();
const hex = (a: Uint8Array) =>
  Array.from(a, (x) => x.toString(16).padStart(2, "0")).join("");
const digest = async (s: string) =>
  hex(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)),
    ),
  );
const days = 30 * 86400;
const cookie = "bytey_session";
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
    (c.req.header("x-bytey") !== "2" ||
      (origin && origin !== new URL(c.req.url).origin))
  )
    return c.json({ error: "来源校验失败" }, 403);
  await next();
});
app.get("/api/health", async (c) => {
  const count = await c.env.DB.prepare(
    "SELECT COUNT(*) AS n FROM questions WHERE version=1",
  ).first("n");
  return c.json({ version: 2, questions: count });
});
app.get("/api/library", async (c) => {
  const db = c.env.DB;
  const revision = await db
    .prepare("SELECT max(rowid) AS r FROM questions")
    .first<number>("r");
  if (!revision) return c.json({ error: "题库暂不可用" }, 503);
  if (String(revision) === c.req.query("rev")) return c.json({ revision });
  const all = c.req.query("full") === "1";
  const result = await db
    .prepare(
      "SELECT slot,version,payload FROM questions q WHERE " +
        (all ? "" : "editor!='seed' AND ") +
        "version=(SELECT MAX(version) FROM questions WHERE id=q.id) ORDER BY slot,rowid",
    )
    .all<{ slot: number; version: number; payload: string }>();
  return c.json({
    revision,
    items: result.results.map(({ slot, version, payload }) => ({
      slot,
      version,
      q: JSON.parse(payload),
    })),
  });
});
app.use(
  "/api/*",
  bodyLimit({
    maxSize: 320000,
    onError: (c) => c.json({ error: "数据过大" }, 413),
  }),
);
app.use("/api/*", async (c, next) => {
  const key = getCookie(c, cookie);
  c.set("user", null);
  if (key && /^[a-f0-9]{64}$/.test(key)) {
    const [u] = await drizzle(c.env.DB)
      .select({ id: members.id, name: members.name, role: members.role })
      .from(sessions)
      .innerJoin(members, eq(members.id, sessions.member))
      .where(
        and(
          eq(sessions.digest, await digest(key)),
          gt(sessions.expires, Date.now()),
        ),
      )
      .limit(1);
    if (u) c.set("user", u as Identity);
  }
  await next();
});
app.get("/api/session", (c) => c.json(c.get("user")));
app.use("/api/auth/*", async (c, next) => {
  const ip = c.req.header("cf-connecting-ip") || "local";
  if (c.env.AUTH_LIMIT && !(await c.env.AUTH_LIMIT.limit({ key: ip })).success)
    return c.json({ error: "尝试次数过多，请稍后重试" }, 429);
  await next();
});
app.post("/api/auth/login", async (c) => {
  const input = z
    .object({
      key: credentials,
      create: z
        .object({ name: z.string().trim().min(1).max(24), p: legacy })
        .optional(),
    })
    .safeParse(await c.req.json<{ code?: string }>().catch(() => null));
  if (!input.success)
    return c.json({ error: "请检查密钥、昵称和本地进度" }, 400);
  const { key, create } = input.data,
    db = drizzle(c.env.DB);
  const fingerprint = await digest(key);
  if (create) {
    // Only the first creation can import local history. Never overwrite an existing account.
    const p = create.p;
    p.done = [...new Set(p.done)].filter((id) => !p.wrong.includes(id));
    p.saved = [...new Set(p.saved)];
    p.wrong = [...new Set(p.wrong)];
    p.claimed = [...new Set(p.claimed)];
    await db
      .insert(members)
      .values({
        id: crypto.randomUUID(),
        fingerprint,
        name: create.name,
        created: Date.now(),
        progress: JSON.stringify(p),
      })
      .onConflictDoNothing();
  }
  const [u] = await db
    .select({ id: members.id, name: members.name, role: members.role })
    .from(members)
    .where(eq(members.fingerprint, fingerprint))
    .limit(1);
  if (!u) return c.json({ error: "密钥不匹配，请检查后重试" }, 401);
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  await db.insert(sessions).values({
    digest: await digest(token),
    member: u.id,
    expires: Date.now() + days * 1000,
  });
  setCookie(c, cookie, token, {
    httpOnly: true,
    sameSite: "Lax",
    path: "/",
    secure: c.req.url.startsWith("https:"),
    maxAge: days,
  });
  return c.json(u);
});
app.post("/api/auth/logout", async (c) => {
  const key = getCookie(c, cookie);
  if (key)
    await drizzle(c.env.DB)
      .delete(sessions)
      .where(eq(sessions.digest, await digest(key)));
  deleteCookie(c, cookie, { path: "/" });
  return c.json({ ok: true });
});
app.post("/api/auth/owner", async (c) => {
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
    let p = JSON.parse(current.progress) as Study;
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
            "SELECT q.id,q.version,json_extract(q.payload,'$.options') opts FROM questions q JOIN json_each(?) j ON q.id=json_extract(j.value,'$.id') AND q.version=json_extract(j.value,'$.version')",
          )
          .bind(JSON.stringify(answers))
          .all<{ id: string; version: number; opts: string | null }>()
      : null;
    const inserts = [];
    for (const e of pending) {
      e.at = Math.min(Date.now(), e.at);
      if (e.kind === "answer") {
        const row = lookup?.results.find(
          (x) => x.id === e.id && x.version === e.version,
        );
        if (!row) return bad();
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
        const required = await db
          .prepare(
            "SELECT id FROM questions WHERE version=1 AND slot BETWEEN ? AND ?",
          )
          .bind(e.value * 5, e.value * 5 + 2)
          .all<{ id: string }>();
        if (
          !required.results.length ||
          !required.results.every((q) => p.done.includes(q.id))
        )
          continue;
      }
      p = apply(p, e);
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
        const { q, slot, version } = input;
        if (!version && !/^X[0-9A-Z-]+$/.test(q.id)) return bad();
        if ((q.kind === "A" || q.kind === "B") && !q.refs.length && !version)
          return bad();
        const r = await db
          .prepare(
            "INSERT OR IGNORE INTO questions(id,version,slot,payload,editor,created) SELECT ?,?,?,?,?,? WHERE (SELECT coalesce(max(version),0) FROM questions WHERE id=?)=? AND NOT EXISTS(SELECT 1 FROM questions WHERE id=? AND version=1 AND slot!=?)",
          )
          .bind(
            q.id,
            version + 1,
            slot,
            JSON.stringify(q),
            user.id,
            Date.now(),
            q.id,
            version,
            q.id,
            slot,
          )
          .run();
        if (!r.meta.changes) throw new ORPCError("CONFLICT");
        return { version: version + 1 };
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
    await env.DB.prepare("DELETE FROM sessions WHERE expires<=?")
      .bind(Date.now())
      .run();
  },
};
