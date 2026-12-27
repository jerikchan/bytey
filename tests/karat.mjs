import assert from "node:assert/strict";
import { local } from "./local.ts";
import { library } from "../apps/api/modules/study/repository.ts";
import { plan, statements } from "../packages/contracts/bank.ts";
import { uxDraft } from "../packages/database/ux-draft.ts";
import { unslopDraft } from "../packages/database/unslop-draft.ts";
import { speakingDraft } from "../packages/database/speaking-draft.ts";
import { vocabularyDraft } from "../packages/database/vocabulary-draft.ts";
import { karatDraft, focus20 } from "../packages/database/karat-draft.ts";
import { apply } from "../packages/contracts/study.ts";
import { init, date } from "../packages/contracts/progress.ts";
import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import { chromium } from "playwright";
import chrome from "@sparticuz/chromium";
const { db, base, mf } = await local();
let browser;
try {
  const publish = async (p) =>
    db.batch(
      statements(p, "karat-test").map((s) =>
        db.prepare(s.sql).bind(...s.params),
      ),
    );
  for (const [i, draft] of [
    uxDraft,
    unslopDraft,
    speakingDraft,
    vocabularyDraft,
  ].entries()) {
    const old = await library(db, i + 1);
    await publish(plan(old, draft(old)));
  }
  const before = await library(db, 5),
    patch = karatDraft(before),
    preview = plan(before, patch);
  assert.deepEqual(before.priority, focus20);
  assert.equal(preview.diff.filter((x) => x.reset).length, 0);
  assert.equal(
    preview.diff.filter((x) => x.fields.some((f) => f.key === "difficulty"))
      .length,
    89,
  );
  assert.equal(preview.rows.length, 232);
  await publish(preview);
  const next = await library(db, 6);
  assert.deepEqual(next.units, before.units);
  assert.deepEqual(next.archived, before.archived);
  const map = Object.fromEntries(next.items.map((e) => [e.q.id, e]));
  assert(
    next.items.every(
      (e) => e.epoch === before.items.find((x) => x.q.id === e.q.id).epoch,
    ),
  );
  assert.equal(map.N58.q.related[0].id, "N59");
  assert.equal(
    map.N58.q.followUps[0].answer,
    "只传 query，使用请求序号防止旧响应覆盖新结果。",
  );
  assert(map.Q12.q.related.some((x) => x.id === "Q12-V2"));
  assert.equal(map.T01.q.extension, "");
  assert.throws(() =>
    plan(next, {
      base: 6,
      reason: "invalid related",
      changes: [
        {
          id: "N58",
          version: 6,
          impact: "minor",
          set: { related: [{ id: "N58", relation: "related" }] },
        },
      ],
    }),
  );
  assert.throws(() =>
    plan(next, {
      base: 6,
      reason: "invalid related",
      changes: [
        {
          id: "N58",
          version: 6,
          impact: "minor",
          set: { related: [{ id: "N99", relation: "related" }] },
        },
      ],
    }),
  );
  const practice = (id, mode) => ({
    kind: "voice-practice",
    id,
    version: map[id].version,
    mode,
    ms: 1000,
    day: date(),
    at: Date.now(),
    key: crypto.randomUUID(),
  });
  const answer = (id, oral = false) => ({
    kind: "answer",
    id,
    version: map[id].version,
    choice: oral ? -1 : 0,
    oral,
    ok: true,
    method: oral ? "voice" : "choice",
    ms: 1000,
    day: date(),
    at: Date.now(),
    key: crypto.randomUUID(),
  });
  const guest = apply(init, practice("E01", "repeat"));
  assert.deepEqual(guest.done, []);
  assert.deepEqual(guest.wrong, []);
  assert.equal(guest.days[date()].voice, 1);
  assert.equal(guest.days[date()].n, 0);
  assert.equal(guest.days[date()].xp, 0);
  const signup = await fetch(base + "/api/auth/sign-up/email", {
    method: "POST",
    headers: {
      origin: base,
      "x-bytey": "3",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      name: "Karat",
      email: crypto.randomUUID() + "@example.com",
      password: crypto.randomUUID(),
    }),
  });
  assert.equal(signup.status, 200);
  const cookie = signup.headers.get("set-cookie").split(";")[0];
  const rpc = createORPCClient(
    new RPCLink({
      url: base + "/api/rpc",
      headers: () => ({ cookie, "x-bytey": "3" }),
    }),
  );
  const member = (await rpc.account.session()).id;
  let result = await rpc.sync({
    member,
    events: [practice("E01", "repeat"), answer("N64", true)],
  });
  assert.deepEqual(result.p.done, []);
  assert.equal(result.p.voicePractice.E01.repeat, 1);
  assert.equal(result.p.voicePractice.N64.interview, 1);
  assert.equal(result.p.days[date()].xp, 0);
  result = await rpc.sync({
    member,
    events: [answer("N64"), answer("E01", true)],
  });
  assert(result.p.done.includes("N64") && result.p.done.includes("E01"));
  assert.equal(result.p.days[date()].xp, 20);
  const event = practice("E01", "repeat");
  result = await rpc.sync({ member, events: [event, event] });
  assert(result.p.done.includes("E01"));
  assert.equal(result.p.voicePractice.E01.repeat, 2);
  assert.equal(result.p.days[date()].xp, 20);
  await assert.rejects(
    rpc.sync({
      member,
      events: [{ ...practice("E01", "repeat"), version: 999 }],
    }),
  );
  console.log(
    "Release 6: 232 cards unchanged in placement/epochs; 89 difficulty; related validation, legacy and signed-in practice separation OK",
  );
  browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN || (await chrome.executablePath()),
    args: ["--no-sandbox"],
  });
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await page.goto(base);
  await page.getByRole("button", { name: "Karat 专项训练" }).click();
  await page
    .getByRole("heading", { name: "Karat 专项", exact: true })
    .waitFor();
  assert.equal(await page.locator(".karat-panel .item").count(), 20);
  await page.getByLabel("专项训练路径").selectOption("native-js");
  assert((await page.locator(".karat-panel .item").count()) > 30);
  await page
    .locator(".karat-panel .item")
    .filter({ hasText: "N58 ·" })
    .getByRole("button")
    .click();
  await click("查看参考答案");
  await page
    .locator(".related-item")
    .filter({ hasText: "N59" })
    .getByRole("button", { name: "加入练习" })
    .click();
  await click("已掌握 +10 XP");
  assert.match(await page.locator(".question-meta").innerText(), /N59/);
  await click("退出练习");
  await page.getByLabel("专项训练路径").waitFor();
  assert.equal(await page.getByLabel("专项训练路径").inputValue(), "native-js");
  await page.getByLabel("专项训练路径").selectOption("mock");
  assert.equal(await page.locator(".karat-stage").count(), 7);
  assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  await page.screenshot({ path: "/tmp/bytey36-karat.png", fullPage: true });
  await click("英语口语");
  await click("跟读");
  await page.getByLabel("搜索口语题").fill("X212");
  const repeat = map.X212.q.speaking.repeat;
  assert.equal(await page.locator(".speaking-preview").textContent(), repeat);
  await page.locator(".speaking-item button").first().click();
  assert.equal(await page.locator(".listen-card p").textContent(), repeat);
  assert.equal(await page.getByText(map.X212.q.en, { exact: true }).count(), 0);
  await click("完成练习");
  await click("完成并返回");
  const progress = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("bytey-3-guest")),
  );
  assert(progress.done.includes("N58"));
  assert(!progress.done.includes("X212"));
  assert.equal(progress.voicePractice.X212.repeat, 1);
  await click("全部题库");
  await page.locator('input[placeholder="搜索题号、关键词…"]').fill("N01");
  await click("更多操作 N01");
  await page.getByRole("button", { name: "口述练习 N01", exact: true }).click();
  await click("查看参考答案");
  await click("完成练习");
  await click("完成并返回");
  const p = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("bytey-3-guest")),
  );
  assert(!p.done.includes("N01") && p.voicePractice.N01.interview === 1);
  // The default surface shows search + one filter entry; advanced controls are hidden.
  const button = (name) => page.getByRole("button", { name, exact: true });
  await click("全部题库");
  const beforeCount = await page.locator(".list-result-row b").innerText();
  assert.equal(await page.getByLabel("题目范围").isVisible(), false);
  await button("筛选").click();
  await page.getByLabel("题目范围").selectOption("重点 20");
  assert.equal(
    await page.locator(".list-result-row b").innerText(),
    "共 20 题",
  );
  await button("完成").click();
  assert.equal(await page.getByLabel("题目范围").isVisible(), false);
  await page.locator(".bank-item .item > button").first().click();
  await click("退出练习");
  assert.equal(
    await page.locator(".list-result-row b").innerText(),
    "共 20 题",
  );
  await page.locator(".filter-toggle").click();
  assert.equal(await page.getByLabel("题目范围").inputValue(), "重点 20");
  await button("重置筛选").click();
  assert.equal(
    await page.locator(".list-result-row b").innerText(),
    beforeCount,
  );
  await page.getByLabel("难度").focus();
  await page.keyboard.press("Escape");
  assert.equal(await page.getByLabel("题目范围").isVisible(), false);
  assert.equal(
    await page
      .locator(".filter-toggle")
      .evaluate((el) => el === document.activeElement),
    true,
  );
  for (const width of [320, 390, 1366]) {
    await page.setViewportSize({ width, height: 844 });
    await page.locator(".filter-toggle").click();
    assert(
      await page.evaluate(() => document.body.scrollWidth <= innerWidth),
      "bank filter overflow " + width,
    );
    await page.screenshot({ path: "/tmp/bytey37-bank-" + width + ".png" });
    await button("完成").click();
    await click("英语口语");
    assert.equal(await page.getByLabel("口语分类").isVisible(), true);
    await page.getByLabel("口语分类").selectOption("technical");
    assert.equal(await page.getByLabel("技术知识点").isVisible(), false);
    await page.locator(".filter-toggle").click();
    const options = await page
      .getByLabel("技术知识点")
      .locator("option")
      .allTextContents();
    assert(options.length > 1);
    await page.getByLabel("技术知识点").selectOption({ index: 1 });
    const n = await page.locator(".speaking-item").count();
    assert(n > 0 && n <= 21);
    await button("完成").click();
    await page.locator(".speaking-item button").first().click();
    await click("退出练习");
    assert.equal(await page.getByLabel("口语分类").inputValue(), "technical");
    assert.equal(await page.locator(".speaking-item").count(), n);
    assert(
      await page.evaluate(() => document.body.scrollWidth <= innerWidth),
      "speaking overflow " + width,
    );
    await page.screenshot({ path: "/tmp/bytey37-speaking-" + width + ".png" });
    await click("全部题库");
  }
  assert.deepEqual(errors, []);
  console.log(
    "Mobile guest: targeted direct answer, queue related, 7-stage mock, repeat and optional oral practice remain independent",
  );
} finally {
  await browser?.close();
  await mf.dispose();
}
