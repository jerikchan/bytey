import assert from "node:assert/strict";
import http from "node:http";
import { readFileSync } from "node:fs";
import { chromium } from "playwright";
import chrome from "@sparticuz/chromium";
import { local } from "./local.ts";
const app = await local();
const current = JSON.parse(readFileSync("out/version.json", "utf8"));
const next = { version: "3.5.1", buildId: "1234567890abcdef" };
const third = { version: "3.5.2", buildId: "abcdef1234567890" };
const fourth = { version: "3.5.3", buildId: "0123456789abcdef" };
let release = current,
  broken = false;
const mime = {
  ".html": "text/html",
  ".js": "application/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".woff2": "font/woff2",
  ".webp": "image/webp",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".webmanifest": "application/manifest+json",
};
const server = http.createServer(async (req, res) => {
  try {
    const path = new URL(req.url, "http://localhost").pathname;
    if (path.startsWith("/api/")) {
      const headers = {
        ...req.headers,
        host: new URL(app.base).host,
        origin: app.base,
      };
      delete headers["content-length"];
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const r = await fetch(app.base + req.url, {
        method: req.method,
        headers,
        body: ["GET", "HEAD"].includes(req.method)
          ? undefined
          : Buffer.concat(chunks),
        redirect: "manual",
      });
      const h = Object.fromEntries(r.headers);
      delete h["content-encoding"];
      delete h["content-length"];
      res.writeHead(r.status, h);
      res.end(Buffer.from(await r.arrayBuffer()));
      return;
    }
    const file = path === "/" ? "/index.html" : path;
    let data = readFileSync("out" + file);
    if (broken && file.endsWith(".js") && file != "/sw.js") {
      res.writeHead(503, { "content-type": "text/plain" });
      res.end("not available");
      return;
    }
    if (file === "/sw.js" || file === "/index.html" || file === "/version.json")
      data = data
        .toString()
        .replaceAll(current.buildId, release.buildId)
        .replaceAll(current.version, release.version);
    const ext = file.substring(file.lastIndexOf("."));
    res.writeHead(200, {
      "content-type": mime[ext] ?? "application/octet-stream",
      "cache-control": "no-store",
    });
    res.end(data);
  } catch (e) {
    res.writeHead(404);
    res.end(String(e));
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const url = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || (await chrome.executablePath()),
  args: ["--no-sandbox"],
});
try {
  const context = await browser.newContext();
  const p = await context.newPage();
  p.setDefaultTimeout(20000);
  const build = () =>
    p.locator('meta[name="bytey-build"]').getAttribute("content");
  const update = () =>
    p.evaluate(async () => {
      const r = await navigator.serviceWorker.getRegistration();
      await r.update();
    });
  const lesson = p.getByRole("button", { name: "层叠与继承" });
  await p.goto(url);
  await lesson.waitFor();
  await p.waitForFunction(() => !!navigator.serviceWorker.controller);
  assert.equal(await build(), current.buildId);
  await p.getByRole("button", { name: "学习设置" }).first().click();
  assert(await p.getByRole("button", { name: "GitHub 登录" }).isDisabled());
  assert(await p.getByRole("button", { name: "Google 登录" }).isDisabled());
  await p.getByRole("button", { name: "完成", exact: true }).click();
  await lesson.click();
  await p.locator(".quiz h1").waitFor();
  release = next;
  await update();
  await p.waitForFunction(
    async () => !!(await navigator.serviceWorker.getRegistration())?.waiting,
  );
  assert.equal(await build(), current.buildId);
  await p.locator(".quiz h1").waitFor();
  await p.getByRole("button", { name: "退出练习" }).click();
  await p.waitForFunction(
    (id) => document.querySelector('meta[name="bytey-build"]')?.content === id,
    next.buildId,
  );
  await lesson.waitFor();
  assert.equal(await build(), next.buildId);
  // A broken release must never displace the usable version.
  broken = true;
  release = third;
  await update();
  await p.waitForFunction(
    async () => !(await navigator.serviceWorker.getRegistration())?.installing,
  );
  assert.equal(await build(), next.buildId);
  assert.equal(
    await p.evaluate(
      async () => !!(await navigator.serviceWorker.getRegistration())?.waiting,
    ),
    false,
  );
  broken = false;
  await p.getByRole("button", { name: "学习设置" }).first().click();
  await p.getByRole("button", { name: "检查更新", exact: true }).click();
  await p.getByRole("button", { name: "立即更新", exact: true }).waitFor();
  await p.getByRole("button", { name: "立即更新", exact: true }).click();
  await p.waitForFunction(
    (id) => document.querySelector('meta[name="bytey-build"]')?.content === id,
    third.buildId,
  );
  await lesson.waitFor();
  // A new shell can arrive via online navigation while an old worker still controls it.
  // The same-build waiting worker still needs activation (no extra page reload).
  await p.getByRole("button", { name: "学习设置" }).first().click();
  release = fourth;
  await update();
  await p.waitForFunction(
    async () => !!(await navigator.serviceWorker.getRegistration())?.waiting,
  );
  const other = await p.context().newPage();
  await other.goto(url);
  await other.waitForFunction(
    (id) => document.querySelector('meta[name="bytey-build"]')?.content === id,
    fourth.buildId,
  );
  await other.getByRole("button", { name: "层叠与继承" }).waitFor();
  await other.waitForFunction(
    async () => !(await navigator.serviceWorker.getRegistration())?.waiting,
  );
  await other.close();
  console.log(
    "PWA: installed, deferred quiz update, failed download preserves current app, manual retry and activation passed",
  );
} finally {
  await browser.close();
  await app.mf.dispose();
  server.closeAllConnections();
  await new Promise((r) => server.close(r));
}
