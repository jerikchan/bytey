import assert from "node:assert/strict";
import { local } from "./local.ts";
import { library } from "../apps/api/modules/study/repository.ts";
import { plan, statements } from "../packages/contracts/bank.ts";
import { uxDraft } from "../packages/database/ux-draft.ts";
import { unslopDraft } from "../packages/database/unslop-draft.ts";
import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import { chromium } from "playwright";
import chrome from "@sparticuz/chromium";
const app = await local();
let browser;
try {
  const { db, base } = app;
  const publish = (p) =>
    db.batch(
      statements(p, "editorial-test").map((s) =>
        db.prepare(s.sql).bind(...s.params),
      ),
    );
  const first = await library(db, 1);
  await publish(plan(first, uxDraft(first)));
  const before = await library(db, 2);
  const patch = unslopDraft(before);
  const draft = plan(before, patch);
  await publish(draft);
  const current = await library(db, 3);
  assert.equal(current.items.length, 198);
  assert.equal(current.archived.length, 5);
  assert(current.items.every((e) => e.q.taskType && e.q.answerMode));
  assert.equal(
    current.units.flatMap((u) => u.lessons.flatMap((l) => l.ids)).length,
    193,
  );
  assert.deepEqual(await library(db, 2), before);
  const q = (id) => current.items.find((e) => e.q.id === id).q;
  assert.deepEqual(q("X101").correctIndices, [0, 1, 3]);
  const bad = (set) =>
    plan(current, {
      base: 3,
      reason: "invalid",
      changes: [{ id: "X101", version: 3, impact: "minor", set }],
    });
  for (const set of [
    { correctIndices: [0, 0] },
    { correctIndices: [9, 1] },
    { correctIndices: [0] },
    { correctIndices: [0, 1, 2, 3] },
    { taskType: null },
    { answerMode: "single" },
  ])
    assert.throws(() => bad(set));
  const course = {
    units: current.units,
    priority: current.priority,
    phrases: current.phrases,
    archived: current.archived,
  };
  const changeCourse = (course) =>
    plan(current, { base: 3, reason: "archive test", changes: [], course });
  assert.throws(() => changeCourse(course), /No changes/);
  assert.throws(() => changeCourse({ ...course, archived: [] }));
  assert.throws(() =>
    changeCourse({
      ...course,
      priority: [...course.priority, current.archived[0]],
    }),
  );
  const restore = structuredClone(course);
  const id = current.archived[0];
  restore.archived = restore.archived.filter((x) => x !== id);
  restore.units[0].lessons[0].ids.push(id);
  assert.doesNotThrow(() => changeCourse(restore));
  const pub = createORPCClient(
    new RPCLink({ url: base + "/api/public-rpc", method: "GET" }),
  );
  const idx = await pub.study.index({ release: 3 });
  assert.equal(idx.items.length, 193);
  assert(
    idx.items.every(
      (x) =>
        !current.archived.includes(x.id) &&
        !Object.hasOwn(x, "answer") &&
        !Object.hasOwn(x, "correctIndices"),
    ),
  );
  assert.equal((await pub.study.index({ release: 2 })).items.length, 178);
  assert.equal(idx.items.find((x) => x.id === "X101").answerMode, "multiple");
  const signup = await fetch(base + "/api/auth/sign-up/email", {
    method: "POST",
    headers: { "content-type": "application/json", origin: base },
    body: JSON.stringify({
      name: "Editorial Test",
      email: crypto.randomUUID() + "@example.com",
      password: crypto.randomUUID(),
    }),
  });
  assert.equal(signup.status, 200);
  const cookie = signup.headers.get("set-cookie").split(";")[0],
    member = (await signup.json()).user.id;
  const rpc = createORPCClient(
    new RPCLink({
      url: base + "/api/rpc",
      headers: () => ({ "x-bytey": "3", cookie }),
    }),
  );
  const event = {
    kind: "answer",
    id: "X101",
    version: 3,
    method: "multiple",
    oral: false,
    choice: -1,
    choices: [3, 0, 1],
    ok: false,
    ms: 1000,
    at: Date.now(),
    day: "2026-12-27",
  };
  const sync = (e) =>
    rpc.sync({
      member,
      events: [{ ...event, ...e, key: crypto.randomUUID() }],
    });
  assert((await sync({})).p.done.includes("X101"));
  await sync({ choices: [0, 1], ok: true });
  for (const e of [
    { choices: [0, 0, 1] },
    { choices: [0, 1, 9] },
    { method: "single", choices: undefined, choice: 0 },
  ])
    await assert.rejects(sync(e));
  const history = await rpc.history({ member });
  assert(
    history.some(
      (e) => e.ok && e.method === "multiple" && e.choices.length === 3,
    ),
  );
  assert(history.some((e) => !e.ok && e.choices.length === 2));
  console.log(
    "198 stored, 193 active, archive guard, immutable releases, multiple choice server grading OK",
  );
  browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN || (await chrome.executablePath()),
    args: ["--no-sandbox"],
  });
  const ax = await browser.newPage();
  await ax.setContent(q("X101").code);
  assert.equal(await ax.getByRole("banner").count(), 1);
  assert.equal(await ax.getByRole("main").count(), 1);
  assert.equal(await ax.getByRole("contentinfo").count(), 1);
  await ax.setContent(q("X104").code);
  assert.equal(await ax.getByRole("region", { name: "Pricing" }).count(), 1);
  assert.equal(await ax.getByRole("region").count(), 1);
  await ax.setContent(q("X109").code);
  assert.equal(
    await ax.getByRole("textbox", { name: "Find a product" }).count(),
    1,
  );
  await ax.setContent(q("X110").code);
  assert.equal(await ax.getByRole("textbox", { name: "Email" }).count(), 1);
  const cdp = await ax.context().newCDPSession(ax);
  const tree = await cdp.send("Accessibility.getFullAXTree");
  assert(
    tree.nodes.some(
      (n) =>
        n.role?.value === "textbox" &&
        n.description?.value === "Use your work email.",
    ),
  );
  await ax.setContent(q("X108").code);
  await ax.keyboard.press("Tab");
  assert.equal(
    await ax.evaluate(() => document.activeElement.textContent),
    "C",
  );
  await ax.keyboard.press("Tab");
  assert.equal(
    await ax.evaluate(() => document.activeElement.textContent),
    "D",
  );
  await ax.setContent(q("X113").code);
  assert.equal(await ax.getByRole("button", { name: "Save" }).count(), 0);
  await ax.keyboard.press("Tab");
  assert.equal(
    await ax.evaluate(() => document.activeElement.textContent),
    "Save",
  );
  await ax.setContent(q("X114").code);
  const inertTree = await cdp.send("Accessibility.getFullAXTree");
  assert(
    !inertTree.nodes.some(
      (n) => !n.ignored && n.role?.value === "button" && n.name?.value === "A",
    ),
  );
  await ax.keyboard.press("Tab");
  assert.equal(
    await ax.evaluate(() => document.activeElement.textContent),
    "C",
  );
  await ax.goto("about:blank");
  await ax.setContent(q("X116").code);
  for (const name of ["C", "B", "A", "E"]) {
    await ax.keyboard.press("Tab");
    assert.equal(
      await ax.evaluate(() => document.activeElement.textContent),
      name,
    );
  }
  await ax.close();
  console.log(
    "Chromium accessibility mappings, computed name/description and sequential focus OK",
  );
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
  const launch = async (id) => {
    await click("全部题库");
    await page.locator('input[placeholder="搜索题号、关键词…"]').fill(id);
    await page.locator(".item button").first().click();
    await page.locator(".quiz h1").waitFor();
  };
  await page.goto(base);
  await page.getByRole("button", { name: "层叠与继承" }).waitFor();
  await launch("X101");
  for (const label of [
    "#site-head: banner",
    "#content: main",
    "#site-foot: contentinfo",
  ]) {
    const choice = page.getByRole("checkbox", { name: new RegExp(label) });
    await choice.click();
    assert.equal(await choice.getAttribute("aria-checked"), "true");
  }
  const toggle = page.getByRole("checkbox", { name: /#site-head: banner/ });
  await toggle.focus();
  await page.keyboard.press("Space");
  assert.equal(await toggle.getAttribute("aria-checked"), "false");
  await page.keyboard.press("Space");
  assert.equal(await toggle.getAttribute("aria-checked"), "true");
  await click("检查答案");
  assert((await page.getByText("正确", { exact: true }).count()) >= 3);
  await page.screenshot({ path: "/tmp/bytey32-quiz.png" });
  for (const [id, selector] of [
    ["X104", ".option"],
    ["X111", ".code-draft"],
    ["X107", "#question-draft"],
    ["X120", ".mic-pad"],
  ]) {
    await click("退出练习");
    await launch(id);
    await page.locator(selector).first().waitFor();
  }
  assert.equal(errors.length, 0, errors.join("\n"));
  // Restore an archived ID by course-only edit, then roll back the whole
  // snapshot through the same authenticated API given to external agents.
  await rpc.account.claimOwner({
    code: await db.prepare("SELECT code FROM owner_setup").first("code"),
  });
  const { token } = await rpc.admin.tokens.issue({
    label: "Editorial test",
    hours: 1,
    scopes: ["read", "preview", "publish", "rollback"],
  });
  const bank = async (op, body) => {
    const r = await fetch(base + "/api/bank/v1/" + op, {
      method: body ? "POST" : "GET",
      headers: {
        authorization: "Bearer " + token,
        "content-type": "application/json",
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    assert.equal(r.status, 200, await r.clone().text());
    return r.json();
  };
  const preview = await bank("preview", {
    base: 3,
    reason: "restore one archive",
    changes: [],
    course: restore,
  });
  await bank("publish", { base: 3, previewId: preview.previewId });
  assert.equal((await pub.study.index({ release: 4 })).items.length, 194);
  const rollback = await bank("preview", {
    base: 4,
    target: 3,
    reason: "restore archived snapshot",
  });
  await bank("rollback", { base: 4, previewId: rollback.previewId });
  assert.deepEqual((await bank("export")).archived, current.archived);
  assert.equal((await pub.study.index({ release: 5 })).items.length, 193);
  console.log("Archive restoration and rollback through authenticated API OK");
  console.log(
    "Mobile multi-choice, keyboard toggle, single/text/code/voice rendering OK",
  );
} finally {
  await browser?.close();
  await app.mf.dispose();
}
