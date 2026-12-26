import { Hono, type Context } from "hono";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import { z } from "zod";
import { legacy } from "../shared/contracts";
import {
  providers,
  names,
  type Provider,
  type ProviderStatus,
} from "../shared/oauth";
import {
  cookie,
  digest,
  issue,
  normalize,
  type Env,
  type App,
} from "./session";

export const oauth = new Hono<App>();
const services = {
  github: {
    authorize: "https://github.com/login/oauth/authorize",
    token: "https://github.com/login/oauth/access_token",
    profile: "https://api.github.com/user",
  },
  google: {
    authorize: "https://accounts.google.com/o/oauth2/v2/auth",
    token: "https://oauth2.googleapis.com/token",
    profile: "https://openidconnect.googleapis.com/v1/userinfo",
  },
};
function config(env: Env, provider: Provider) {
  const [id, secret] =
    provider === "github"
      ? [env.GITHUB_CLIENT_ID, env.GITHUB_CLIENT_SECRET]
      : [env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET];
  return id?.trim() && secret?.trim()
    ? { ...services[provider], id: id.trim(), secret: secret.trim() }
    : null;
}
export async function providerStatus(c: Context<App>) {
  const member = c.get("user")?.id ?? null;
  const linked = member
    ? (
        await c.env.DB.prepare(
          "SELECT provider FROM oauth_accounts WHERE member=?",
        )
          .bind(member)
          .all<{ provider: Provider }>()
      ).results.map((r) => r.provider)
    : [];
  return c.json({
    member,
    linked,
    enabled: providers.filter((p) => !!config(c.env, p)),
  } satisfies ProviderStatus);
}
const providerId = z.enum(providers);
const start = z.discriminatedUnion("intent", [
  z.object({ provider: providerId, intent: z.literal("login"), p: legacy }),
  z.object({
    provider: providerId,
    intent: z.literal("link"),
    member: z.uuid(),
  }),
  z.object({
    provider: providerId,
    intent: z.literal("resume"),
    member: z.uuid(),
  }),
]);
const path = "/api/auth/oauth";
const flowCookie = "bytey_oauth";
const ttl = 600;
const encode = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
const random = () => encode(crypto.getRandomValues(new Uint8Array(32)));
const challenge = async (v: string) =>
  encode(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v)),
    ),
  );
function callback(c: Context<App>, provider: Provider) {
  return new URL(path + "/" + provider + "/callback", c.req.url).href;
}

oauth.post("/start", async (c) => {
  const parsed = start.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "请检查档案信息并重试" }, 400);
  const input = parsed.data;
  const { provider, intent } = input;
  const client = config(c.env, provider);
  if (!client) return c.json({ error: names[provider] + " 登录尚未启用" }, 503);
  const member = intent === "login" ? null : input.member;
  const current = c.get("user");
  if (intent === "link" ? current?.id !== member : !!current)
    return c.json({ error: "登录状态有变化，请刷新页面后重试" }, 409);
  const verifier = random(),
    proof = await challenge(verifier),
    state = random();
  await c.env.DB.prepare(
    "INSERT INTO oauth_attempts(state,challenge,provider,intent,member,session_hash,initial_progress,expires) VALUES(?,?,?,?,?,?,?,?)",
  )
    .bind(
      await digest(state),
      proof,
      provider,
      intent,
      member,
      intent === "link" ? await digest(getCookie(c, cookie)!) : null,
      input.intent === "login" ? JSON.stringify(normalize(input.p)) : null,
      Date.now() + ttl * 1000,
    )
    .run();
  setCookie(c, flowCookie, verifier, {
    path,
    maxAge: ttl,
    httpOnly: true,
    sameSite: "Lax",
    secure: c.req.url.startsWith("https:"),
  });
  const url = new URL(client.authorize);
  url.search = new URLSearchParams({
    client_id: client.id,
    redirect_uri: callback(c, provider),
    state,
    response_type: "code",
    code_challenge: proof,
    code_challenge_method: "S256",
    ...(provider === "google"
      ? { scope: "openid profile", prompt: "select_account" }
      : { scope: "", allow_signup: "false", prompt: "select_account" }),
  }).toString();
  return c.json({ url: url.href });
});

async function external(url: string, init: RequestInit) {
  const r = await fetch(url, {
    ...init,
    redirect: "manual",
    signal: AbortSignal.timeout(12000),
  });
  if (!r.ok) throw Error("Provider refused request");
  return (await r.json()) as Record<string, unknown>;
}
async function profile(
  c: Context<App>,
  provider: Provider,
  code: string,
  verifier: string,
) {
  const client = config(c.env, provider);
  if (!client) throw Error("Provider unavailable");
  const headers = { Accept: "application/json", "User-Agent": "Bytey/2.1" };
  const token = await external(client.token, {
    method: "POST",
    headers,
    body: new URLSearchParams({
      grant_type: "authorization_code",
      client_id: client.id,
      client_secret: client.secret,
      redirect_uri: callback(c, provider),
      code,
      code_verifier: verifier,
    }),
  });
  if (
    typeof token.access_token !== "string" ||
    !token.access_token ||
    token.error
  )
    throw Error("Invalid grant");
  // Fetch the subject with this exchange's access token. Never accept identity from the browser.
  const info = await external(client.profile, {
    headers: { ...headers, Authorization: "Bearer " + token.access_token },
  });
  const subject =
    provider === "google"
      ? z.string().min(1).max(255).parse(info.sub)
      : String(z.int().positive().parse(info.id));
  const label = provider === "google" ? info.name : info.login;
  const name =
    (typeof label === "string" ? label.trim().slice(0, 24) : "") ||
    names[provider] + " 学员";
  return { subject, name };
}
type Attempt = {
  intent: "login" | "link" | "resume";
  member: string | null;
  session_hash: string | null;
  initial_progress: string | null;
};
oauth.get("/:provider/callback", async (c) => {
  c.header("Referrer-Policy", "no-referrer");
  const finish = (result: string) => c.redirect("/?oauth=" + result, 303);
  const parsed = providerId.safeParse(c.req.param("provider"));
  const verifier = getCookie(c, flowCookie),
    state = c.req.query("state");
  if (!parsed.success || !verifier || !state || state.length !== 43)
    return finish("expired");
  const provider = parsed.data,
    db = c.env.DB;
  try {
    // One atomic read-and-delete, bound to the browser and to the requested provider.
    const row = await db
      .prepare(
        "DELETE FROM oauth_attempts WHERE state=? AND challenge=? AND provider=? AND expires>? RETURNING intent,member,session_hash,initial_progress",
      )
      .bind(
        await digest(state),
        await challenge(verifier),
        provider,
        Date.now(),
      )
      .first<Attempt>();
    if (!row) return finish("expired");
    deleteCookie(c, flowCookie, { path });
    const code = c.req.query("code");
    if (c.req.query("error") || !code) return finish("cancelled");
    const user = c.get("user");
    if (row.intent === "link") {
      if (
        !user ||
        user.id !== row.member ||
        (await digest(getCookie(c, cookie)!)) !== row.session_hash
      )
        return finish("expired");
    } else if (user) return finish("expired");
    const { subject, name } = await profile(c, provider, code, verifier);
    const lookup = () =>
      db
        .prepare(
          "SELECT member FROM oauth_accounts WHERE provider=? AND subject=?",
        )
        .bind(provider, subject)
        .first<string>("member");
    const account = await lookup();
    const connect = (member: string) =>
      db
        .prepare(
          "INSERT INTO oauth_accounts(provider,subject,member,created) VALUES(?,?,?,?)",
        )
        .bind(provider, subject, member, Date.now());
    if (row.intent === "link") {
      if (account)
        return finish(account === row.member ? "linked" : "conflict");
      try {
        await connect(user!.id).run();
      } catch (e) {
        if (String(e).includes("UNIQUE")) return finish("conflict");
        throw e;
      }
      return finish("linked");
    }
    if (row.intent === "resume" && account !== row.member)
      return finish("mismatch");
    let member = account;
    if (!member) {
      const id = crypto.randomUUID();
      try {
        // A concurrent first login can only win once. D1 rolls back both inserts on conflict.
        await db.batch([
          db
            .prepare(
              "INSERT INTO members(id,fingerprint,name,created,progress) VALUES(?,?,?,?,?)",
            )
            .bind(id, "oauth:" + id, name, Date.now(), row.initial_progress),
          connect(id),
        ]);
        member = id;
      } catch (e) {
        member = await lookup();
        if (!member) throw e;
      }
    }
    await issue(c, member);
    return finish("signed-in");
  } catch {
    return finish("failed");
  }
});
