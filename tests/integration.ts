import { local } from "./local";
import assert from "node:assert/strict";
const { db, base, mf } = await local();
try {
  const send = async (
    path: string,
    body?: unknown,
    cookie = "",
    token = "",
    method = body ? "POST" : "GET",
  ) =>
    fetch(base + "/api/" + path, {
      method,
      headers: {
        origin: base,
        "x-bytey": "3",
        "content-type": "application/json",
        cookie,
        ...(token ? { authorization: "Bearer " + token } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  for (const path of [
    "providers",
    "auth/callback/github",
    "auth/callback/google",
  ])
    assert.equal((await send(path)).status, 404);
  assert.equal(
    (await send("auth/sign-in/social", { provider: "github" })).status,
    404,
  );
  const email = crypto.randomUUID() + "@example.com",
    password = crypto.randomUUID();
  const signup = await send("auth/sign-up/email", {
    name: "Tester",
    email,
    password,
  });
  const cookie = signup.headers.get("set-cookie")?.split(";")[0] || "";
  assert.equal(signup.status, 200, await signup.text());
  const { id } = (await (
    await send("session", undefined, cookie)
  ).json()) as any;
  assert.ok(id);
  console.log("Better Auth signup + session ok");
  assert.equal((await send("bank/tokens", {}, cookie)).status, 403);
  const { createORPCClient } = await import("@orpc/client");
  const { RPCLink } = await import("@orpc/client/fetch");
  const privateClient = (headers: Record<string, string> = {}) =>
    createORPCClient(
      new RPCLink({
        url: base + "/api/rpc",
        headers: () => ({ "x-bytey": "3", ...headers }),
      }),
    ) as import("@orpc/contract").ContractRouterClient<
      typeof import("../packages/contracts/contracts").contract
    >;
  const rpc = privateClient({ cookie });
  const code = await db
    .prepare("SELECT code FROM owner_setup")
    .first<string>("code");
  assert.equal((await rpc.account.session())?.id, id);
  assert.equal(await privateClient().account.session(), null);
  assert.deepEqual(await privateClient().account.providers(), {
    github: false,
    google: false,
  });
  await assert.rejects(rpc.admin.overview(), { code: "FORBIDDEN" });
  await assert.rejects(rpc.account.claimOwner({ code: "0".repeat(48) }), {
    code: "FORBIDDEN",
  });
  assert.equal(
    await db.prepare("SELECT code FROM owner_setup").first("code"),
    code,
  );
  assert.deepEqual(await rpc.account.claimOwner({ code: code! }), { ok: true });
  assert.equal((await rpc.account.session())?.role, "admin");
  assert.equal((await send("owner", { code }, cookie)).status, 403);
  const mint = async (scopes: string[]) =>
    (await (
      await send("bank/tokens", { label: "tests", hours: 1, scopes }, cookie)
    ).json()) as any;
  const { token, id: tokenId } = await mint([
    "read",
    "preview",
    "publish",
    "rollback",
  ]);
  assert.ok(token);
  await assert.rejects(
    privateClient({
      cookie,
      authorization: "Bearer " + token,
    }).admin.overview(),
    { code: "FORBIDDEN" },
  );
  const rpcToken = await rpc.admin.tokens.issue({
    label: "rpc tests",
    hours: 1,
    scopes: ["read"],
  });
  assert((await rpc.admin.tokens.list()).some((t) => t.id === rpcToken.id));
  assert.deepEqual(await rpc.admin.tokens.revoke({ id: rpcToken.id }), {
    revoked: true,
  });
  assert.equal(
    (await send("bank/v1/export", undefined, "", rpcToken.token)).status,
    401,
  );
  assert.equal((await rpc.admin.overview()).users, 1);
  const bank = async (
    path: string,
    body?: unknown,
    bearer = token,
    expected = 200,
  ) => {
    const r = await send("bank/v1/" + path, body, "", bearer);
    const json = (await r.json()) as any;
    assert.equal(r.status, expected, JSON.stringify(json).slice(0, 250));
    return json;
  };
  const snapshot = await bank("export");
  assert.equal(snapshot.items.length, 178);
  const get = async (path: string) => {
    const res = await send(path);
    assert.equal(res.status, 200, path);
    return res.json() as Promise<any>;
  };
  const manifest = await get("study/manifest");
  assert.equal(manifest.revision, 1);
  assert.equal(Object.keys(manifest.epochs).length, 178);
  assert.deepEqual(manifest.units, snapshot.units);
  assert(!("items" in manifest));
  const index = await get("study/index?release=1");
  assert.equal(index.items.length, 178);
  assert(!("answer" in index.items[0]) && !("options" in index.items[0]));
  assert.equal(index.items.find((x) => x.id === "N01").single, true);
  const detail = await get("study/questions?release=1&ids=N01,N02");
  assert.deepEqual(
    detail.items,
    snapshot.items.filter((e) => ["N01", "N02"].includes(e.q.id)),
  );
  assert.equal(
    (await send("study/questions?release=1&ids=N01,N01")).status,
    400,
  );
  assert.equal(
    (await send("study/questions?release=1&ids=N01,Z99")).status,
    404,
  );
  assert.equal((await send("study/index?release=9999")).status, 404);
  assert.equal(
    (
      await send(
        "study/questions?release=1&ids=" +
          Array.from({ length: 41 }, (_, i) => "Q" + i).join(","),
      )
    ).status,
    400,
  );
  let observed:
    | {
        url: string;
        method: string;
        cache: string | null;
        etag: string | null;
        cookie: string | null;
      }
    | undefined;
  const publicRpc = createORPCClient(
    new RPCLink({
      url: base + "/api/public-rpc",
      method: "GET",
      maxUrlLength: 4096,
      fetch: async (request) => {
        const response = await fetch(request);
        observed = {
          url: request.url,
          method: request.method,
          cache: response.headers.get("cache-control"),
          etag: response.headers.get("etag"),
          cookie: response.headers.get("set-cookie"),
        };
        return response;
      },
    }),
  ) as import("@orpc/contract").ContractRouterClient<
    typeof import("../packages/contracts/public-contract").publicContract
  >;
  assert.deepEqual(await publicRpc.study.manifest(), manifest);
  assert.equal(observed!.method, "GET");
  assert.equal(observed!.cache, "public, no-cache");
  assert.equal(observed!.cookie, null);
  assert.ok(observed!.etag);
  assert.equal(
    (
      await fetch(observed!.url, {
        headers: { "if-none-match": observed!.etag! },
      })
    ).status,
    304,
  );
  assert.equal(
    (
      await fetch(observed!.url, {
        headers: { "if-none-match": "W/" + observed!.etag! },
      })
    ).status,
    304,
  );
  assert.deepEqual(await publicRpc.study.index({ release: 1 }), index);
  assert.equal(observed!.cache, "public, max-age=86400, immutable");
  assert.deepEqual(
    await publicRpc.study.questions({ release: 1, ids: ["N01", "N02"] }),
    detail,
  );
  await assert.rejects(
    publicRpc.study.questions({ release: 1, ids: ["N01", "N01"] }),
    { code: "BAD_REQUEST" },
  );
  await assert.rejects(
    publicRpc.study.questions({ release: 1, ids: ["Z99"] }),
    { code: "NOT_FOUND" },
  );
  assert.equal(observed!.cache, "private, no-store");
  assert.deepEqual(await publicRpc.study.catalog(), { revision: 1 });
  assert.equal((await rpc.admin.library()).items.length, 178);
  assert.equal(
    (await send("rpc/account/session", {}, cookie)).headers.get(
      "cache-control",
    ),
    "private, no-store",
  );
  console.log(
    "oRPC public GET + cache headers, private session + owner and admin token scopes OK",
  );
  const libraryResponse = await get("library?release=1");
  assert(
    Buffer.byteLength(JSON.stringify(manifest)) <
      Buffer.byteLength(JSON.stringify(libraryResponse)) / 10,
  );
  const manifestResponse = await send("study/manifest");
  assert.equal(
    (
      await fetch(base + "/api/study/manifest", {
        headers: { "if-none-match": manifestResponse.headers.get("etag")! },
      })
    ).status,
    304,
  );
  console.log("study read models: manifest, index, bounded details", {
    manifest: Buffer.byteLength(JSON.stringify(manifest)),
    library: Buffer.byteLength(JSON.stringify(libraryResponse)),
    index: Buffer.byteLength(JSON.stringify(index)),
    twoQuestions: Buffer.byteLength(JSON.stringify(detail)),
  });
  const q = await bank("export?id=N59");
  assert.ok(q.referencedBy.includes("N58"));
  const events = ["N01", "N02"].map((qid) => ({
    kind: "answer" as const,
    id: qid,
    choice: 0,
    version: 1,
    ok: false,
    oral: false,
    at: Date.now(),
    key: crypto.randomUUID(),
    day: "2026-12-26",
    ms: 100,
  }));
  const a = await rpc.sync({ member: id, events });
  assert.deepEqual(a.p.done, ["N01", "N02"]);
  assert.equal((await rpc.sync({ member: id, events })).rev, a.rev);
  const patch = {
    base: 1,
    reason: "correct key and clarify",
    changes: [
      { id: "N01", version: 1, impact: "minor", set: { zh: "说明权重" } },
      {
        id: "N02",
        version: 1,
        impact: "major",
        set: { options: ["Blue", "Red", "Purple"] },
      },
    ],
  };
  const readOnly = await mint(["read"]);
  await bank("preview", patch, readOnly.token, 403);
  await bank(
    "preview",
    { ...patch, changes: [...patch.changes, patch.changes[0]] },
    token,
    422,
  );
  const preview = await bank("preview", patch);
  assert.deepEqual(
    preview.diff.map((x) => x.reset),
    [false, true],
  );
  assert.equal((await bank("export")).revision, 1);
  const receipt = { base: 1, previewId: preview.previewId };
  await bank("rollback", receipt, token, 409);
  await bank("publish", receipt);
  await bank("publish", receipt, token, 409);
  assert.equal((await bank("export?id=N02")).epoch, 2);
  assert.deepEqual(await get("study/questions?release=1&ids=N01,N02"), detail);
  const updated = await get("study/manifest");
  assert.equal(updated.revision, 2);
  assert.deepEqual(await publicRpc.study.manifest(), updated);
  assert.deepEqual(
    await publicRpc.study.questions({ release: 1, ids: ["N01", "N02"] }),
    detail,
  );
  assert.equal(updated.epochs.N02, 2);
  assert.equal(
    (await get("study/questions?release=2&ids=N02")).items[0].q.options[0],
    "Blue",
  );
  assert.equal((await bank("export?id=N01")).epoch, 1);
  const changed = await rpc.sync({ member: id, events: [] });
  assert.deepEqual(changed.p.done, ["N01"]);
  assert.deepEqual(changed.p.wrong, ["N02"]);
  const late = await rpc.sync({
    member: id,
    events: [{ ...events[1], key: crypto.randomUUID() }],
  });
  assert.deepEqual(late.p.done, ["N01"]);
  const history = await rpc.history({ member: id });
  assert.equal(history.length, 3);
  assert(history.every((e) => e.kind === "answer" && e.version === 1 && e.ok));
  const back = await bank("preview", {
    base: 2,
    target: 1,
    reason: "restore baseline",
  });
  await bank("rollback", { base: 2, previewId: back.previewId });
  assert.deepEqual((await bank("export")).items, snapshot.items);
  const expiring = await mint(["read"]);
  await db
    .prepare("UPDATE bank_tokens SET expires=0 WHERE id=?")
    .bind(expiring.id)
    .run();
  await bank("export", undefined, expiring.token, 401);
  const large = await bank("preview", {
    base: 3,
    reason: "batch regression",
    changes: snapshot.items.map(({ q, version }) => ({
      id: q.id,
      version,
      impact: "minor",
      set: { title: q.title + " · 测试" },
    })),
  });
  assert.equal(large.diff.length, 178);
  await bank("publish", { base: 3, previewId: large.previewId });
  assert.equal(
    (await bank("export")).items.filter((i) => i.version === 4).length,
    178,
  );
  console.log(
    "minor/major mastery, historical grading, 178 edits and expiry OK",
  );
  await send("bank/tokens/" + tokenId, undefined, cookie, "", "DELETE");
  await bank("export", undefined, token, 401);
  const catalog = await send("catalog");
  assert.equal(
    (
      await fetch(base + "/api/catalog", {
        headers: { "if-none-match": catalog.headers.get("etag")! },
      })
    ).status,
    304,
  );
  assert.equal((await send("auth/sign-out", {}, cookie)).status, 200);
  assert.equal(await (await send("session", undefined, cookie)).json(), null);
  assert.equal(
    (await send("auth/sign-in/email", { email, password })).status,
    200,
  );
  console.log(
    "Scopes, previews, publish, replay protection, rollback, revocation, ETag, sign-out and sign-in OK",
  );
} finally {
  await mf.dispose();
}
