import { chromium } from "playwright";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN,
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(4500);
  p.on("pageerror", (e) => console.error(e));
  const url = process.env.TEST_URL || "http://127.0.0.1:4420/";
  const click = (s) =>
    p.getByRole("button", { name: s, exact: true }).first().click();
  for (const w of [1366, 390, 320]) {
    await p.setViewportSize({ width: w, height: 900 });
    await p.goto(url);
    await p.waitForTimeout(450);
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
  await click("查看参考答案");
  await click("已掌握 +10 XP");
  await click("完成并返回");
  const state = await p.evaluate(() =>
    JSON.parse(localStorage.getItem("bytey-1")),
  );
  assert(
    state.saved.includes("T03") &&
      state.done.length === 3 &&
      !state.wrong.length,
  );
  console.log("Passed", state);
} finally {
  await browser.close();
}
