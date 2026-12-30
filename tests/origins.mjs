import assert from "node:assert/strict";
import { local } from "./local.ts";
import {
  applicationOriginAllowed,
  oauthOriginAllowed,
  sameOriginAuthHeaders,
} from "../packages/security/origins.ts";

const primary = "http://127.0.0.1:4452";
const appOnly = "https://app-only.example";
const githubOnly = "https://github-ready.example";
const denied = "https://not-an-app.example";
const appOrigins = [primary, appOnly, githubOnly].join(",");
const config = {
  APP_ALLOWED_ORIGINS: appOrigins,
  GITHUB_OAUTH_ALLOWED_ORIGINS: [primary, githubOnly, denied].join(","),
  GOOGLE_OAUTH_ALLOWED_ORIGINS: primary,
};
assert.equal(applicationOriginAllowed(config, appOnly), true);
assert.equal(oauthOriginAllowed(config, appOnly, "github"), false);
assert.equal(oauthOriginAllowed(config, githubOnly, "github"), true);
assert.equal(oauthOriginAllowed(config, githubOnly, "google"), false);
assert.equal(oauthOriginAllowed(config, denied, "github"), false);
assert.equal(applicationOriginAllowed({}, appOnly), false);
assert.equal(
  applicationOriginAllowed(
    { APP_ALLOWED_ORIGINS: "https://*.example" },
    appOnly,
  ),
  false,
);
assert.equal(
  applicationOriginAllowed({ APP_ALLOWED_ORIGINS: appOnly + "/path" }, appOnly),
  false,
);
assert.equal(
  applicationOriginAllowed(
    { APP_ALLOWED_ORIGINS: "http://app-only.example" },
    "http://app-only.example",
  ),
  false,
);
const headers = sameOriginAuthHeaders(
  new Request(appOnly + "/", {
    headers: {
      host: "attacker.example",
      "x-forwarded-host": "attacker.example",
      "x-forwarded-proto": "http",
      forwarded: "host=attacker.example",
    },
  }),
);
assert.equal(headers.get("host"), "app-only.example");
assert.equal(headers.has("x-forwarded-host"), false);
assert.equal(headers.has("x-forwarded-proto"), false);
assert.equal(headers.has("forwarded"), false);
console.log(
  "Exact application host and independent per-provider allowlists passed",
);

const app = await local(undefined, {
  ...config,
  SOCIAL_AUTH_ENABLED: "true",
  GITHUB_CLIENT_ID: "fake-github-client",
  GITHUB_CLIENT_SECRET: "fake-github-secret",
  GOOGLE_CLIENT_ID: "fake-google-client.apps.googleusercontent.com",
  GOOGLE_CLIENT_SECRET: "fake-google-secret",
});
try {
  const { mf, db } = app;
  const request = (host, path, options = {}) =>
    mf.dispatchFetch(host + "/api/" + path, options);
  const post = (host, path, body, extra = {}) =>
    request(host, path, {
      method: "POST",
      headers: {
        origin: host,
        "content-type": "application/json",
        "x-bytey": "3",
        ...extra,
      },
      body: JSON.stringify(body),
    });
  for (const host of [primary, appOnly, githubOnly]) {
    const health = await request(host, "health");
    assert.equal(health.status, 200, await health.clone().text());
    assert.equal(typeof (await health.json()).questions, "number");
  }
  const deniedHealth = await request(denied, "health", {
    headers: { "x-forwarded-host": "app-only.example" },
  });
  assert.equal(deniedHealth.status, 403);
  assert.equal(
    (await post(appOnly, "auth/sign-in/social", { provider: "github" })).status,
    404,
  );
  assert.equal(
    (await post(appOnly, "auth/sign-in/social", { provider: "google" })).status,
    404,
  );
  assert.equal(
    (await request(appOnly, "auth/callback/github?code=fake&state=fake"))
      .status,
    404,
  );
  assert.equal(
    (await post(githubOnly, "auth/sign-in/social", { provider: "google" }))
      .status,
    404,
  );
  assert.equal(
    (await post(denied, "auth/sign-in/social", { provider: "github" })).status,
    403,
  );
  const github = await post(
    githubOnly,
    "auth/sign-in/social",
    { provider: "github", callbackURL: denied },
    { "x-forwarded-host": "attacker.example", "x-forwarded-proto": "http" },
  );
  assert.equal(github.status, 200, await github.clone().text());
  const url = new URL((await github.json()).url);
  assert.equal(url.hostname, "github.com");
  assert.equal(
    url.searchParams.get("redirect_uri"),
    githubOnly + "/api/auth/callback/github",
  );
  const authEmail = {
    name: "Origin test",
    email: crypto.randomUUID() + "@example.com",
    password: crypto.randomUUID(),
  };
  const rejected = await post(appOnly, "auth/sign-up/email", authEmail, {
    origin: denied,
  });
  assert.equal(rejected.status, 403);
  const signup = await post(appOnly, "auth/sign-up/email", authEmail);
  assert.equal(signup.status, 200, await signup.clone().text());
  const cookie = signup.headers.get("set-cookie")?.split(";")[0] || "";
  assert(cookie);
  const session = await request(appOnly, "session", { headers: { cookie } });
  assert.equal(session.status, 200);
  assert((await session.json()).id);
  const noSession = await request(appOnly, "session");
  assert.equal(await noSession.json(), null);
  const bankDenied = await request(appOnly, "bank/v1/export");
  assert.equal(bankDenied.status, 401);
  const missingClientHeader = await request(appOnly, "owner", {
    method: "POST",
    headers: { origin: appOnly, "content-type": "application/json", cookie },
    body: "{}",
  });
  assert.equal(missingClientHeader.status, 403);
  assert.equal((await missingClientHeader.json()).error, "来源校验失败");
  const adminDenied = await post(
    appOnly,
    "bank/tokens",
    { label: "no admin", hours: 1, scopes: ["read"] },
    { cookie },
  );
  assert.equal(adminDenied.status, 403);
  assert.equal(
    await db.prepare("SELECT count(*) AS n FROM user").first("n"),
    1,
  );
  console.log(
    "Public API on aliases, OAuth gating, email session, host spoofing, CSRF, client header, bank token and admin restrictions passed",
  );
} finally {
  await app.mf.dispose();
}
