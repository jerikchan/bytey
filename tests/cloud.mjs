import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import { build } from "esbuild";
const {
  outputFiles: [worker],
} = await build({
  entryPoints: ["server/index.ts"],
  bundle: true,
  write: false,
  format: "esm",
  platform: "browser",
  target: "es2022",
});
const mf = new Miniflare(
  convertV4MiniflareOptions({
    modules: true,
    script: worker.text,
    compatibilityDate: "2026-06-19",
    d1Databases: ["DB"],
  }),
);
try {
  const db = await mf.getD1Database("DB");
  const setup = readFileSync("migrations/0001_initial.sql", "utf8")
    .split(";")
    .filter((x) => x.trim());
  await db.batch(setup.map((x) => db.prepare(x)));
  const data = JSON.parse(
    execFileSync("node", ["scripts/seed.mjs", "--json"], { encoding: "utf8" }),
  );
  await db.batch(
    data.map((x) =>
      db
        .prepare("INSERT INTO questions VALUES(?,1,?,?,'seed',0)")
        .bind(x.q.id, x.slot, JSON.stringify(x.q)),
    ),
  );
  const url = (await mf.ready).origin;
  const post = (path, body, cookie = "") =>
    fetch(url + "/api/" + path, {
      method: "POST",
      headers: { "content-type": "application/json", cookie, "x-bytey": "2" },
      body: JSON.stringify(body),
    });
  const p = {
    done: ["T03"],
    wrong: [],
    saved: [],
    claimed: [],
    unit: 0,
    days: {},
    goal: 50,
  };
  async function login(
    key = "BY2-" +
      crypto.randomUUID().replaceAll("-", "") +
      crypto.randomUUID().replaceAll("-", "").slice(0, 16),
    create = true,
  ) {
    const res = await post("auth/login", {
      key,
      create: create ? { name: "test", p } : undefined,
    });
    assert.equal(res.status, 200);
    const cookie = res.headers.get("set-cookie").split(";")[0],
      user = await res.json();
    const rpc = createORPCClient(
      new RPCLink({
        url: url + "/api/rpc",
        headers: { cookie, "x-bytey": "2" },
      }),
    );
    return {
      cookie,
      rpc,
      user,
      key,
      sync: (...events) => rpc.sync({ member: user.id, events }),
    };
  }
  const providers = await (await fetch(url + "/api/providers")).json();
  assert.deepEqual(providers.enabled, []);
  assert.equal(
    (await post("auth/oauth/start", { intent: "login", provider: "github", p }))
      .status,
    503,
  );
  const baseline = await (await fetch(url + "/api/library?full=1")).json();
  assert.equal(baseline.items.length, 178);
  const a = await login(),
    b = await login(a.key, false),
    other = await login();
  assert.equal(a.user.id, b.user.id);
  assert.deepEqual((await a.sync()).p, p);
  await assert.rejects(other.rpc.history({ member: a.user.id }), {
    code: "FORBIDDEN",
  });
  await assert.rejects(other.rpc.admin.overview(), { code: "FORBIDDEN" });
  const answer = {
    kind: "answer",
    id: "T01",
    day: "2026-12-26",
    at: Date.now(),
    choice: 0,
    oral: false,
    ms: 2000,
    version: 1,
    key: crypto.randomUUID(),
    ok: false,
  };
  await a.sync(answer, answer);
  const replay = await b.sync(answer);
  assert.equal(replay.p.days[answer.day].xp, 10);
  assert.equal(replay.p.review.T01.tries, 1);
  const one = {
    ...answer,
    key: crypto.randomUUID(),
    choice: 1,
    at: Date.now(),
  };
  const two = {
    kind: "save",
    id: "T03",
    day: answer.day,
    at: Date.now(),
    key: crypto.randomUUID(),
    on: true,
  };
  const results = await Promise.allSettled([a.sync(one), b.sync(two)]);
  for (const r of results)
    if (r.status === "rejected") assert.equal(r.reason.code, "CONFLICT");
  const after = await b.sync(one, two);
  assert.deepEqual(after.p.saved, ["T03"]);
  assert.deepEqual(after.p.wrong, ["T01"]);
  assert.equal(after.p.days[answer.day].n, 2);
  assert.equal((await a.rpc.history({ member: a.user.id })).length, 2);
  const code = (await db.prepare("SELECT code FROM owner_setup").first()).code;
  assert.equal((await post("auth/owner", { code }, a.cookie)).status, 200);
  assert.equal((await post("auth/owner", { code }, other.cookie)).status, 403);
  const entry = baseline.items.find((x) => x.q.id === "T01");
  entry.q.title = "New title";
  entry.q.options.reverse();
  await assert.rejects(other.rpc.admin.publish(entry), { code: "FORBIDDEN" });
  assert.equal((await a.rpc.admin.publish(entry)).version, 2);
  await assert.rejects(a.rpc.admin.publish(entry), { code: "CONFLICT" });
  const published = await (await fetch(url + "/api/library")).json();
  assert.equal(published.items[0].q.title, "New title");
  const old = await a.sync({
    ...answer,
    key: crypto.randomUUID(),
    at: Date.now(),
  });
  assert.equal(old.p.days[answer.day].xp, 20);
  assert.equal((await post("auth/logout", {}, a.cookie)).status, 200);
  await assert.rejects(a.sync());
  console.log(
    "D1 + Worker passed: seed, migration, auth, isolation, retry, concurrent devices, review, permissions, publishing, version compatibility, logout",
  );
} finally {
  await mf.dispose();
}
