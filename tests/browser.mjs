import { chromium } from "playwright";
import assert from "node:assert/strict";
import chrome from "@sparticuz/chromium";
import { local } from "./local.ts";
const app = await local();

const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || (await chrome.executablePath()),
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(10000);
  p.on("pageerror", (e) => console.error(e));
  const url = app.base + "/";
  const click = (s) =>
    p.getByRole("button", { name: s, exact: true }).first().click();
  // Every cold viewport uses a fresh browser context (no persisted snapshot).
  for (const w of [1366, 390, 320]) {
    const cold = await browser.newPage({
      viewport: { width: w, height: 900 },
      serviceWorkers: "block",
    });
    cold.setDefaultTimeout(10000);
    let release;
    const gate = new Promise((r) => {
      release = r;
    });
    await cold.route("**/api/public-rpc/study/snapshot*", async (route) => {
      await gate;
      await route.continue();
    });
    try {
      await cold.goto(url, { waitUntil: "domcontentloaded" });
      const skeleton = cold.getByTestId("home-skeleton");
      await skeleton.waitFor();
      assert.equal(await skeleton.getAttribute("aria-busy"), "true");
      assert(
        await cold
          .getByRole("button", { name: "全部题库", exact: true })
          .first()
          .isEnabled(),
      );
      assert.equal(
        await cold.getByRole("button", { name: "层叠与继承" }).count(),
        0,
      );
      assert(
        await cold.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
      await cold.screenshot({ path: "/tmp/bytey-skeleton-" + w + ".png" });
    } finally {
      release();
    }
    await cold.getByRole("button", { name: "层叠与继承" }).waitFor();
    await cold.getByTestId("home-skeleton").waitFor({ state: "detached" });
    await cold.close();
  }
  // Slow identity never gates public browsing, and immediately visible data
  // cannot be written under the wrong guest identity. No per-question request.
  let resumeSession;
  const sessionGate = new Promise((r) => {
    resumeSession = r;
  });
  const observed = [];
  const log = (req) => observed.push(new URL(req.url()).pathname);
  p.on("request", log);
  const slowSession = async (route) => {
    await sessionGate;
    await route.continue();
  };
  await p.route("**/api/rpc/account/session", slowSession);
  try {
    await p.setViewportSize({ width: 1366, height: 900 });
    await p.goto(url, { waitUntil: "domcontentloaded" });
    const lesson = p.getByRole("button", { name: "层叠与继承" });
    await lesson.waitFor();
    assert(
      await lesson.isDisabled(),
      "do not write guest progress before identity",
    );
    assert(
      await p
        .getByRole("button", { name: "全部题库", exact: true })
        .first()
        .isEnabled(),
    );
    assert.equal(
      observed.filter((x) => x === "/api/public-rpc/study/snapshot").length,
      1,
    );
    resumeSession();
    await p.waitForFunction(
      () => !document.querySelector('[aria-label="层叠与继承"]').disabled,
    );
    await lesson.click();
    await p.locator(".quiz h1").waitFor();
    assert.equal(await p.getByTestId("quiz-skeleton").count(), 0);
    await p.getByRole("button", { name: "退出练习" }).click();
    await lesson.waitFor();
    assert(
      !observed.some((x) =>
        /\/api\/(library|study\/|public-rpc\/study\/(manifest|index|questions))/.test(
          x,
        ),
      ),
    );
  } finally {
    resumeSession();
    await p.unroute("**/api/rpc/account/session", slowSession);
    p.off("request", log);
  }
  console.log(
    "cold local suspense, public snapshot before identity, no lesson requests OK",
  );
  // A persistent failure shows a local recovery action after one automatic retry.
  const failed = await browser.newPage({ serviceWorkers: "block" });
  failed.setDefaultTimeout(10000);
  let failSnapshot = true,
    attempts = 0;
  await failed.route("**/api/public-rpc/study/snapshot*", async (route) => {
    attempts++;
    return failSnapshot
      ? route.fulfill({ status: 503, body: "offline" })
      : route.continue();
  });
  await failed.goto(url);
  await failed.locator("main.center").getByRole("alert").waitFor();
  assert.equal(attempts, 2);
  assert(
    await failed
      .getByRole("button", { name: "全部题库", exact: true })
      .first()
      .isEnabled(),
  );
  failSnapshot = false;
  await failed
    .locator("main.center")
    .getByRole("button", { name: "重试", exact: true })
    .click();
  await failed.getByRole("button", { name: "层叠与继承" }).waitFor();
  assert.equal(attempts, 3);
  await failed.close();
  for (const w of [1366, 390, 320]) {
    await p.setViewportSize({ width: w, height: 900 });
    await p.goto(url);
    await p.getByRole("button", { name: "层叠与继承" }).waitFor();
    await p.screenshot({ path: "/tmp/home" + w + ".png" });
    assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  }
  await click("层叠与继承");
  await p.screenshot({ path: "/tmp/quiz.png" });
  await p
    .locator(".option")
    .filter({ hasText: "Green / Orange / Blue" })
    .click();
  await click("检查答案");
  await click("继续");
  await click("退出练习");
  await p.reload();
  await p.waitForTimeout(500);
  await p.locator("nav button").nth(2).click();
  await p.locator(".item button").first().click();
  await p
    .locator(".option")
    .filter({ hasText: "Green / Orange / Red" })
    .click();
  await click("检查答案");
  await click("继续");
  await click("完成并返回");
  await p.getByText("暂时没有错题").waitFor();
  await click("学习路径");
  await click("单元目录");
  await p.locator(".unitRow").nth(1).click();
  await p.getByText("JavaScript 核心", { exact: true }).waitFor();
  await click("全部题库");
  await p.locator("input").fill("T03");
  await p.locator(".item button").first().click();
  await click("收藏题目");
  await p.locator(".option").filter({ hasText: "A → B → D" }).click();
  await click("检查答案");
  await click("继续");
  await click("完成并返回");
  await click("英语口语");
  await p.locator(".item button").first().click();
  await p.locator(".voice-panel .mic-pad").waitFor();
  await p.getByRole("button", { name: "退出练习" }).click();

  const state = await p.evaluate(() =>
    JSON.parse(localStorage.getItem("bytey-3-guest")),
  );
  assert(
    state.saved.includes("T03") &&
      state.done.length === 2 &&
      !state.wrong.length,
  );
  await click("学习设置");
  await p.getByText("应用资源已缓存", { exact: false }).waitFor();
  assert(await p.getByRole("button", { name: "GitHub 登录" }).isDisabled());
  assert(await p.getByRole("button", { name: "Google 登录" }).isDisabled());
  await click("邮箱注册");
  await p.fill("[name=name]", "Test");
  await p.fill("[name=email]", crypto.randomUUID() + "@example.com");
  await p.fill("[name=password]", crypto.randomUUID());
  // Logged-in progress is also independent of the public curriculum.
  let releaseSync, notifySync;
  const syncStarted = new Promise((r) => {
    notifySync = r;
  });
  const syncGate = new Promise((r) => {
    releaseSync = r;
  });
  const signedInSync = async (route) => {
    notifySync();
    await syncGate;
    await route.continue();
  };
  await p.route("**/api/rpc/sync", signedInSync);
  try {
    await click("创建账号");
    await Promise.race([
      syncStarted,
      new Promise((_, reject) =>
        setTimeout(() => reject(Error("sync not requested")), 10000),
      ),
    ]);
    await p.getByRole("button", { name: "层叠与继承" }).waitFor();
    await p.waitForFunction(
      () => document.querySelector('[aria-label="层叠与继承"]').disabled,
    );
    assert(
      await p
        .getByRole("button", { name: "全部题库", exact: true })
        .first()
        .isEnabled(),
    );
  } finally {
    releaseSync();
    await p.waitForFunction(
      () => !document.querySelector('[aria-label="层叠与继承"]')?.disabled,
    );
    await p.unroute("**/api/rpc/sync", signedInSync);
  }
  await click("层叠与继承");
  await p
    .locator(".option")
    .filter({ hasText: "Green / Orange / Red" })
    .click();
  await click("检查答案");
  await click("继续");
  await click("退出练习");
  await click("学习设置");
  await p.getByText("已同步", { exact: true }).waitFor();
  if (app) {
    assert.equal(
      await app.db.prepare("SELECT count(*) n FROM journal").first("n"),
      1,
    );
    const code = await app.db
      .prepare("select code from owner_setup")
      .first("code");
    await p.goto(url + "admin/");
    await p.getByLabel("授权码").fill(code);
    await click("验证身份");
    await p.getByText("编辑题目", { exact: true }).waitFor();
    await p.getByText("AI 题库访问令牌", { exact: true }).click();
    await p.locator("[name=label]").fill("QA");
    await click("签发令牌");
    await p.locator("code").filter({ hasText: "byt_" }).waitFor();
    await click("撤销");
    await p.getByText("已撤销", { exact: false }).waitFor();
  }
  console.log(
    "mobile, desktop, PWA, review, guest, sign-up, cloud progress and admin OK",
  );
} finally {
  await browser.close();
  await app?.mf.dispose();
}
