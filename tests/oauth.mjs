import assert from "node:assert/strict";
import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import { local } from "./local.ts";
const app = await local(undefined, {
  SOCIAL_AUTH_ENABLED: "true",
  GITHUB_CLIENT_ID: "fake-github-client",
  GITHUB_CLIENT_SECRET: "fake-github-secret",
  GOOGLE_CLIENT_ID: "fake-google-client.apps.googleusercontent.com",
  GOOGLE_CLIENT_SECRET: "fake-google-secret",
});
try {
  const { base, db } = app;
  const rpc = createORPCClient(
    new RPCLink({ url: base + "/api/rpc", headers: { "x-bytey": "3" } }),
  );
  assert.deepEqual(await rpc.account.providers(), {
    github: true,
    google: true,
  });
  const rejected = await fetch(base + "/api/auth/sign-in/social", {
    method: "POST",
    headers: { origin: "https://untrusted.example", "content-type": "application/json" },
    body: JSON.stringify({ provider: "github" }),
  });
  assert.equal(rejected.status, 403);
  for (const provider of ["github", "google"]) {
    const r = await fetch(base + "/api/auth/sign-in/social", {
      method: "POST",
      headers: {
        origin: base,
        "x-bytey": "3",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        provider,
        callbackURL: "https://untrusted.example",
        errorCallbackURL: "https://untrusted.example",
        scopes: ["repo"],
      }),
    });
    assert.equal(r.status, 200, await r.clone().text());
    const data = await r.json();
    const url = new URL(data.url);
    assert.equal(
      url.hostname,
      provider === "github" ? "github.com" : "accounts.google.com",
    );
    assert.equal(
      url.searchParams.get("redirect_uri"),
      base + "/api/auth/callback/" + provider,
    );
    assert(url.searchParams.get("state"));
    assert(!url.searchParams.get("scope")?.includes("repo"));
    // Reject callbacks lacking a legitimate state, do not create a user.
    const invalid = await fetch(
      base + "/api/auth/callback/" + provider + "?code=fake&state=invalid",
      { redirect: "manual" },
    );
    assert(
      [302, 400, 401, 403].includes(invalid.status),
      await invalid.clone().text(),
    );
    assert.equal(
      await db.prepare("SELECT count(*) AS n FROM user").first("n"),
      0,
    );
  }
  console.log(
    "OAuth provider availability, authorization URL, callback state and untrusted input checks passed",
  );
} finally {
  await app.mf.dispose();
}
