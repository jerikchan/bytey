import assert from "node:assert/strict";
import { chromium } from "playwright";
import chrome from "@sparticuz/chromium";
import { local } from "./local.ts";
const app = await local();
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || (await chrome.executablePath()),
  args: ["--no-sandbox"],
});
const prefix = "/brand/bytey/v2/";
try {
  for (const width of [1366, 820, 390, 320]) {
    for (const colorScheme of ["light", "dark"]) {
      const c = await browser.newContext({
        viewport: { width, height: 800 },
        colorScheme,
        serviceWorkers: "block",
      });
      const page = await c.newPage();
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(app.base + "/", { waitUntil: "domcontentloaded" });
      const logo = page.locator(".byteyBrandIcon img:visible");
      await logo.waitFor();
      const expected =
        prefix +
        "svg/" +
        (colorScheme === "dark" ? "obsidian" : "snow") +
        ".svg";
      await page.waitForFunction(
        (path) =>
          Array.from(document.querySelectorAll(".byteyBrandIcon img")).some(
            (img) =>
              img.getBoundingClientRect().width &&
              img.complete &&
              img.naturalWidth &&
              new URL(img.currentSrc).pathname === path,
          ),
        expected,
      );
      assert.equal(await logo.count(), 1);
      assert(
        await page.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
      assert.equal(
        await page
          .locator('link[rel="icon"][type="image/svg+xml"]')
          .getAttribute("href"),
        prefix + "web/favicon.svg",
      );
      await page.getByRole("button", { name: "层叠与继承" }).waitFor();
      assert.equal(errors.length, 0, errors.join("\n"));
      if (width === 390 || width === 1366) {
        await page.screenshot({
          path: "/tmp/bytey-brand-" + width + "-" + colorScheme + ".png",
        });
      }
      await c.close();
    }
  }
  const context = await browser.newContext({
    viewport: { width: 390, height: 800 },
    colorScheme: "light",
  });
  const page = await context.newPage();
  await page.goto(app.base + "/");
  await page.getByRole("button", { name: "层叠与继承" }).waitFor();
  await page.waitForFunction(
    () => Boolean(navigator.serviceWorker.controller),
    null,
    { timeout: 30000 },
  );
  for (const path of [
    "svg/snow.svg",
    "svg/obsidian.svg",
    "web/favicon.svg",
    "web/favicon.ico",
    "web/icon-512.png",
  ]) {
    assert(
      await page.evaluate(
        async (s) => Boolean(await caches.match(s)),
        prefix + path,
      ),
      path + " is not offline cached",
    );
  }
  await context.setOffline(true);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator(".byteyBrandIcon img:visible").waitFor();
  await page.waitForFunction(() =>
    Array.from(document.querySelectorAll(".byteyBrandIcon img")).some(
      (img) =>
        img.getBoundingClientRect().width && img.complete && img.naturalWidth,
    ),
  );
  await page.emulateMedia({ colorScheme: "dark" });
  await page.waitForFunction(() =>
    Array.from(document.querySelectorAll(".byteyBrandIcon img")).some(
      (img) =>
        img.getBoundingClientRect().width &&
        img.complete &&
        img.naturalWidth &&
        img.currentSrc.endsWith("/obsidian.svg"),
    ),
  );
  await context.close();
  const admin = await browser.newPage({ colorScheme: "dark" });
  await admin.goto(app.base + "/admin/index.html");
  await admin.locator(".adminBrandIcon img").waitFor();
  await admin.waitForFunction(() =>
    document
      .querySelector(".adminBrandIcon img")
      ?.currentSrc.endsWith("/obsidian.svg"),
  );
  await admin.close();
  console.log(
    "Bytey v2 Snow brand: desktop/mobile, light/dark, favicon, offline PWA and admin OK",
  );
} finally {
  await browser.close();
  await app.mf.dispose();
}
