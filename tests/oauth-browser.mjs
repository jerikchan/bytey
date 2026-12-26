import { chromium } from "playwright";

import assert from "node:assert/strict";

// The page and Worker run locally. Intercept authorization before it leaves Chromium.
export async function browserFlow(base, challenges) {
  const b = await chromium.launch({
    executablePath: process.env.CHROME_BIN,
    args: ["--no-sandbox"],
  });
  try {
    const p = await b.newPage({
      viewport: { width: 360, height: 790 },
      isMobile: true,
      hasTouch: true,
      serviceWorkers: "block",
    });

    const failures = [];
    p.on("pageerror", (e) => failures.push(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400) failures.push([r.status(), r.url().split("?")[0]]);
    });
    p.setDefaultTimeout(11000);
    await p.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      if (url.origin === base) return route.continue();
      if (["github.com", "accounts.google.com"].includes(url.host)) {
        const dest = new URL(url.searchParams.get("redirect_uri"));
        const code = "browser-" + url.host;
        challenges.set(code, url.searchParams.get("code_challenge"));
        dest.searchParams.set("state", url.searchParams.get("state"));
        dest.searchParams.set("code", code);
        return route.fulfill({ status: 302, headers: { location: dest.href } });
      }
      return route.abort();
    });
    const open = () => p.locator(".sync-strip").click();
    const ready = () => p.locator(".sync-box").getByText("已同步").waitFor();
    p.on("dialog", (d) => d.accept());
    await p.goto(base);
    await open();
    await p.locator(".provider.github").click();
    await ready();
    await p.locator(".provider.github").getByText("已绑定").waitFor();
    await p.locator(".provider.google").click();
    await p.getByText(/绑定成功/).waitFor();
    await ready();
    await p.locator(".provider.google").getByText("已绑定").waitFor();
    const id = () =>
      p.evaluate(() => JSON.parse(localStorage.getItem("bytey-profile-v2")).id);
    const user = await id();
    await p.getByText("退出登录", { exact: true }).click();
    await p
      .locator(".provider.google")
      .getByText("登录", { exact: true })
      .click();
    await ready();
    assert.equal(await id(), user);
    assert(
      await p.locator("dialog").evaluate((d) => d.scrollWidth <= d.clientWidth),
    );
    assert.deepEqual(failures, []);
    console.log(
      "Browser passed: GitHub sign-in, Google link, logout, Google sign-in to same profile",
    );
  } finally {
    await b.close();
  }
}
