import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN,
  args: ["--no-sandbox"],
});
const url = "http://127.0.0.1:4420/";
try {
  const newPage = async () => {
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    p.setDefaultTimeout(10000);
    p.on("pageerror", (e) => console.error(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400) console.log(r.status(), r.url().split("?")[0]);
    });
    await p.goto(url);
    await p.waitForFunction(() => !!navigator.serviceWorker.controller);
    return p;
  };
  const a = await newPage();
  const click = (p, name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await a.evaluate(() =>
    localStorage.setItem(
      "bytetrail-1",
      JSON.stringify({
        done: ["T03"],
        saved: ["T02"],
        days: { "2026-1-2": { xp: 10, n: 1, voice: 0 } },
      }),
    ),
  );
  await a.reload();
  await a.locator(".sync-strip").click();
  await a.screenshot({ path: "/tmp/b-settings.png" });
  await click(a, "启用云同步");
  const key = await a.locator(".sync-box code").textContent();
  await a.locator(".sync-box input").first().fill("小字节测试");
  await a.locator(".sync-box input[type=checkbox]").check();
  await click(a, "创建并同步");
  await a.locator(".sync-box").getByText("已同步").waitFor();
  await click(a, "完成");
  await a.context().setOffline(true);
  await click(a, "层叠与继承");
  await a
    .locator(".option")
    .filter({ hasText: "Green / Orange / Red" })
    .click();
  await click(a, "检查答案");
  await a.waitForTimeout(350);
  await a.reload();
  await a.getByText("继续学习").waitFor();
  await a.context().setOffline(false);
  await a
    .locator(".sync-strip")
    .getByText(/已同步/)
    .waitFor();
  const b = await newPage();
  await b.locator(".sync-strip").click();
  await click(b, "已有密钥");
  await b.locator("input[type=password]").fill(key);
  await click(b, "登录");
  await b.locator(".sync-box").getByText("已同步").waitFor();
  await click(b, "完成");
  await b.getByText("继续学习").waitFor();
  assert((await b.locator(".mobile").innerText()).includes("20 XP"));
  await click(b, "学习成就");
  await click(b, "最近 30 次云端作答");
  await b.locator(".history-line").waitFor();
  await b.screenshot({ path: "/tmp/b-history.png" });
  await b.goto(url + "admin/");
  await b.getByRole("heading", { name: "题库管理员" }).waitFor();
  if (process.env.LOCAL_OWNER) {
    await b.getByLabel("授权码").fill(process.env.LOCAL_OWNER);
    await click(b, "验证身份");
    await b.getByRole("heading", { name: "编辑题目" }).waitFor();
    await b.setViewportSize({ width: 1220, height: 820 });
    await b.screenshot({ path: "/tmp/b-admin.png" });
    await click(b, "新题");
    const fields = {
      标题: "流式传输测试",
      英文题目: "Test?",
      中文题意: "测试",
      中文解析: "解析",
      英文口语参考: "Answer",
    };
    for (const [key, value] of Object.entries(fields))
      await b.getByLabel(key, { exact: true }).fill(value);
    b.on("dialog", (d) => d.accept());
    await click(b, "发布");
    await b.getByText(/已发布 v1/).waitFor();
    await a.reload();
    await click(a, "全部题库");
    await a.getByText("流式传输测试").first().waitFor();
  }
  console.log(
    "Guest migration → cloud → offline reload → retry → second browser → history → admin passed",
  );
} finally {
  await browser.close();
}
