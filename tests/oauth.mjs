import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const worker = (
  await build({
    entryPoints: ["server/index.ts"],
    bundle: true,
    write: false,
    format: "esm",
    platform: "browser",
    target: "es2022",
  })
).outputFiles[0];
const challenges = new Map();
const publicIds = { github: "sample-github", google: "sample-google" };
let verified = 0;
async function mock(request) {
  const u = new URL(request.url);
  const provider = u.hostname.includes("github") ? "github" : "google";
  if (request.method === "POST") {
    const data = new URLSearchParams(await request.text());
    const code = data.get("code");
    const proof = createHash("sha256")
      .update(data.get("code_verifier"))
      .digest("base64url");
    if (
      proof !== challenges.get(code) ||
      data.get("client_id") !== publicIds[provider] ||
      data.get("client_secret") !== "test-only-" + provider ||
      data.get("redirect_uri") !==
        base + "/api/auth/oauth/" + provider + "/callback"
    )
      return Response.json({ error: "invalid_request" }, { status: 400 });
    if (code === "invalid") return Response.json({ error: "invalid_grant" });
    verified++;
    return Response.json({ access_token: code });
  }
  const code = request.headers.get("authorization")?.split(" ")[1];
  if (!code) return new Response("", { status: 401 });
  if (request.url === "https://api.github.com/user")
    return Response.json({
      id: code.startsWith("browser-") ? 79 : code === "other" ? 78 : 77,
      login: "same",
    });
  if (request.url === "https://openidconnect.googleapis.com/v1/userinfo")
    return Response.json({
      sub: code.startsWith("browser-") ? "99" : "77",
      name: "same",
    });
  return new Response("", { status: 404 });
}
const mf = new Miniflare(
  convertV4MiniflareOptions({
    modules: true,
    script: worker.text,
    compatibilityDate: "2026-06-19",
    d1Databases: ["DB"],
    bindings: {
      GITHUB_CLIENT_ID: publicIds.github,
      GITHUB_CLIENT_SECRET: "test-only-github",
      GOOGLE_CLIENT_ID: publicIds.google,
      GOOGLE_CLIENT_SECRET: "test-only-google",
    },
    outboundService: mock,
    ...(process.env.BROWSER_OAUTH === "1"
      ? {
          assets: {
            directory: "out",
            run_worker_first: ["/api/*"],
            routerConfig: { has_user_worker: true },
          },
        }
      : {}),
  }),
);
const base = (await mf.ready).origin;
const db = await mf.getD1Database("DB");
const data = {
  unit: 0,
  done: ["T03"],
  saved: ["N02"],
  claimed: [],
  goal: 50,
  days: {},
  wrong: [],
};
function post(path, body, cookie = "", origin = base) {
  return fetch(base + "/api/auth/" + path, {
    method: "POST",
    headers: {
      cookie,
      origin,
      "x-bytey": "2",
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
}
async function get(path, cookie = "") {
  return (await fetch(base + "/api/" + path, { headers: { cookie } })).json();
}
function cookieOf(r, key) {
  return r.headers
    .getSetCookie()
    .find((x) => x.startsWith(key + "="))
    ?.split(";")[0];
}
async function begin(provider, member = null, cookie = "", p = data) {
  const intent = member ? (cookie ? "link" : "resume") : "login";
  const r = await post("oauth/start", { provider, intent, member, p }, cookie);
  assert.equal(r.status, 200);
  const { url } = await r.json(),
    auth = new URL(url),
    s = auth.searchParams;
  assert.equal(
    auth.host,
    provider === "google" ? "accounts.google.com" : "github.com",
  );
  assert.equal(s.get("code_challenge_method"), "S256");
  assert.equal(s.get("scope"), provider === "google" ? "openid profile" : "");
  assert(!url.includes("test-only"));
  assert(r.headers.get("set-cookie").includes("HttpOnly"));
  const flow = cookieOf(r, "bytey_oauth");
  assert(flow);
  return async function finish(
    code = "regular",
    expected = "signed-in",
    opts = {},
  ) {
    challenges.set(code, s.get("code_challenge"));
    const dest = new URL(s.get("redirect_uri"));
    if (opts.swap) dest.pathname = dest.pathname.replace(provider, "google");
    dest.searchParams.set("state", opts.state || s.get("state"));
    dest.searchParams.set("code", code);
    if (opts.cancel) dest.searchParams.set("error", "access_denied");
    const r = await fetch(dest, {
      redirect: "manual",
      headers: {
        cookie: [opts.session ?? cookie, opts.missing ? "" : flow]
          .filter(Boolean)
          .join("; "),
      },
    });
    assert.equal(r.status, 303);
    assert.equal(r.headers.get("location"), "/?oauth=" + expected);
    const session = cookieOf(r, "bytey_session");
    if (expected === "signed-in") assert(session);
    else assert(!session);
    return session;
  };
}
try {
  for (const f of ["0001_initial", "0002_oauth"]) {
    const sql = readFileSync("migrations/" + f + ".sql", "utf8")
      .split(";")
      .filter((x) => x.trim());
    await db.batch(sql.map((x) => db.prepare(x)));
  }
  assert.equal(
    (
      await post(
        "oauth/start",
        { provider: "github", intent: "login", p: data },
        "",
        "https://another.example",
      )
    ).status,
    403,
  );
  assert.equal(
    (await post("oauth/start", { provider: "other", intent: "login", p: data }))
      .status,
    400,
  );
  assert.equal(
    (
      await post("oauth/start", {
        provider: "google",
        intent: "link",
        member: crypto.randomUUID(),
      })
    ).status,
    409,
  );
  const go = await begin("github");
  await go("one", "expired", { missing: true });
  await go("one", "expired", { state: "x".repeat(43) });
  await go("one", "expired", { swap: true });
  const first = await go();
  const a = await get("session", first);
  assert.equal(a.role, "learner");
  await go("one", "expired");
  assert.equal(verified, 1);
  const google = await (await begin("google"))();
  const b = await get("session", google);
  assert.notEqual(a.id, b.id);
  const relog = await (
    await begin("github", null, "", { ...data, done: [] })
  )();
  assert.equal((await get("session", relog)).id, a.id);
  assert.deepEqual(
    JSON.parse(
      (
        await db
          .prepare("SELECT progress FROM members WHERE id=?")
          .bind(a.id)
          .first()
      ).progress,
    ).done,
    ["T03"],
  );
  await (
    await begin("google", a.id, first)
  )("normal", "conflict");
  await (
    await begin("github", a.id, first)
  )("other", "conflict");
  await (
    await begin("github", b.id, google)
  )("other", "expired", { session: first });
  await (
    await begin("github", b.id, google)
  )("other", "linked");
  assert.deepEqual((await get("providers", google)).linked.sort(), [
    "github",
    "google",
  ]);
  await (
    await begin("github", a.id)
  )("other", "mismatch");
  await (
    await begin("google")
  )("invalid", "failed");
  await (
    await begin("google")
  )("ignored", "cancelled", { cancel: true });
  const late = await begin("google");
  await db.prepare("UPDATE oauth_attempts SET expires=0").run();
  await late("late", "expired");
  const legacy = await post("login", {
    key: "BY2-" + "c".repeat(48),
    create: { name: "Existing", p: data },
  });
  const old = (await legacy.json()).id;
  await (
    await begin("github", old, cookieOf(legacy, "bytey_session"))
  )("regular", "conflict");
  await db
    .prepare("DELETE FROM oauth_accounts WHERE member=?")
    .bind(a.id)
    .run();
  await (
    await begin("github", old, cookieOf(legacy, "bytey_session"))
  )("regular", "linked");
  const restored = await (await begin("github", old))();
  assert.equal((await get("session", restored)).id, old);
  assert.equal(
    (await db.prepare("SELECT count(*) n FROM members").first()).n,
    3,
  );
  console.log(
    "OAuth mock passed: PKCE, browser binding, single use, expiry, provider isolation, conflict, key-account link, cancel, retry, guest preservation",
  );
  if (process.env.BROWSER_OAUTH === "1") {
    const bank = JSON.parse(readFileSync("app/bank.json", "utf8"));
    await db
      .prepare("INSERT INTO questions VALUES(?,1,0,?,'seed',0)")
      .bind(bank[0].id, JSON.stringify(bank[0]))
      .run();
    const { browserFlow } = await import("./oauth-browser.mjs");
    await browserFlow(base, challenges);
  }
} finally {
  await mf.dispose();
}
