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
  // Hold the manifest so we can observe the real shell and local loading UI.
  for (const w of [1366, 390, 320]) {
    await p.setViewportSize({ width: w, height: 900 });
    let release;
    const gate = new Promise((resolve) => {
      release = resolve;
    });
    const hold = async (route) => {
      await gate;
      await route.continue();
    };
    await p.route("**/api/public-rpc/study/manifest*", hold);
    try {
      await p.goto(url, { waitUntil: "domcontentloaded" });
      const skeleton = p.getByTestId("home-skeleton");
      await skeleton.waitFor();
      assert.equal(await skeleton.getAttribute("aria-busy"), "true");
      assert(
        await p
          .getByRole("button", { name: "全部题库", exact: true })
          .first()
          .isEnabled(),
      );
      assert.equal(
        await p.getByRole("button", { name: "层叠与继承" }).count(),
        0,
      );
      assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
      await p.screenshot({ path: "/tmp/bytey-skeleton-" + w + ".png" });
    } finally {
      release();
    }
    await p.getByRole("button", { name: "层叠与继承" }).waitFor();
    await p.getByTestId("home-skeleton").waitFor({ state: "detached" });
    await p.unroute("**/api/public-rpc/study/manifest*", hold);
  }
  // A slow session must not block the curriculum, and a slow phrase/detail
  // request cannot hide the nav or curriculum. No full-bank request on boot.
  let resumeSession, resumeQuestions;
  const sessionGate = new Promise((r) => {
    resumeSession = r;
  });
  const questionGate = new Promise((r) => {
    resumeQuestions = r;
  });
  const observed = [];
  const log = (req) => observed.push(new URL(req.url()).pathname);
  p.on("request", log);
  const slowSession = async (route) => {
    await sessionGate;
    await route.continue();
  };
  const slowQuestions = async (route) => {
    await questionGate;
    await route.continue();
  };
  await p.route("**/api/rpc/account/session", slowSession);
  await p.route("**/api/public-rpc/study/questions?*", slowQuestions);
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
    assert(!observed.includes("/api/library"));
    assert(!observed.includes("/api/study/manifest"));
    assert(!observed.includes("/api/public-rpc/study/index"));
    assert(
      !observed.some((x) =>
        /\/(quiz|speaking|recorder|question-list)-.*\.js$/.test(x),
      ),
      "lazy features not downloaded on home",
    );
    resumeSession();
    await p.waitForFunction(
      () => !document.querySelector('[aria-label="层叠与继承"]').disabled,
    );
    await lesson.click();
    await p.getByTestId("quiz-skeleton").waitFor();
    await p.getByRole("button", { name: "退出练习" }).click();
    await lesson.waitFor();
    assert(!observed.includes("/api/library"));
  } finally {
    resumeSession();
    resumeQuestions();
    await p.unroute("**/api/rpc/account/session", slowSession);
    await p.unroute("**/api/public-rpc/study/questions?*", slowQuestions);
    p.off("request", log);
  }
  console.log(
    "local suspense: nav/path independent, identity guarded, questions lazy",
  );
  // A failing manifest should be retryable without unmounting the real shell.
  let failManifest = true;
  const failedManifest = async (route) =>
    failManifest
      ? route.fulfill({ status: 503, body: "offline" })
      : route.continue();
  await p.route("**/api/public-rpc/study/manifest*", failedManifest);
  await p.goto(url);
  await p.locator("main.center").getByRole("alert").waitFor();
  assert(
    await p
      .getByRole("button", { name: "全部题库", exact: true })
      .first()
      .isEnabled(),
  );
  failManifest = false;
  await p
    .locator("main.center")
    .getByRole("button", { name: "重试", exact: true })
    .click();
  await p.getByRole("button", { name: "层叠与继承" }).waitFor();
  await p.unroute("**/api/public-rpc/study/manifest*", failedManifest);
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
  assert.equal(await p.getByText(/GitHub|Google|第三方登录/).count(), 0);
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
