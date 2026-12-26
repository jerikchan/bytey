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
  // Hold the revision request so the initial loading UI is observable.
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
    await p.route("**/api/catalog", hold);
    try {
      await p.goto(url, { waitUntil: "domcontentloaded" });
      const skeleton = p.getByTestId("home-skeleton");
      await skeleton.waitFor();
      assert.equal(await skeleton.getAttribute("aria-busy"), "true");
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
    await p.unroute("**/api/catalog", hold);
  }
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
  await click("创建账号");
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
