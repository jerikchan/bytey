import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROME_BIN,
  args: ["--no-sandbox"],
});
try {
  const ctx = await b.newContext({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  const p = await ctx.newPage();
  const url = process.env.TEST_URL || "http://127.0.0.1:4420/";
  p.setDefaultTimeout(8500);
  p.on("pageerror", (e) => console.error(e));
  await p.goto(url);
  await p.waitForFunction(() => !!navigator.serviceWorker.controller);
  for (const w of [320, 360, 375, 390, 430, 768]) {
    await p.setViewportSize({ width: w, height: 844 });
    const rects = await p
      .locator("nav button")
      .evaluateAll((btns) =>
        btns.map((el) => [
          el.offsetWidth,
          el.getBoundingClientRect().left,
          el.innerText,
          el.offsetHeight,
        ]),
      );
    assert(
      rects.length === 5 &&
        rects.every(
          ([width, x, t, h]) =>
            width > 47 &&
            Math.abs(width - rects[0][0]) <= 1 &&
            h >= 48 &&
            t.length === 2,
        ),
    );
    assert(rects[4][1] + rects[4][0] > w * 0.8);
    console.log(
      w,
      rects.map((r) => r[0]),
    );
    if (w === 390) await p.screenshot({ path: "/tmp/nav-new.png" });
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await p.getByRole("button", { name: "学习设置" }).click();
  await p.getByText("已缓存题库，可离线练习。").waitFor();
  await p.getByRole("button", { name: "完成", exact: true }).click();
  await ctx.setOffline(true);
  await p.reload();
  await p.getByRole("button", { name: "层叠与继承" }).click();
  await p
    .locator(".option")
    .filter({ hasText: "Green / Orange / Red" })
    .click();
  await p.getByText("检查答案").click();
  await p.getByText("答对了！", { exact: false }).waitFor();
  await p.reload();
  await p.getByText("继续学习").waitFor();
  assert(await p.locator("img.panda").evaluate((img) => img.naturalWidth > 0));
  console.log("Offline practice and reload OK");
} finally {
  await b.close();
}
