import assert from "node:assert/strict";
import { local } from "./local.ts";
import { chromium } from "playwright";
import chrome from "@sparticuz/chromium";
import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import {
  library,
  studyIndex,
  studyManifest,
} from "../apps/api/modules/study/repository.ts";
import { plan, statements } from "../packages/contracts/bank.ts";
import {
  studySnapshotSchema,
  studyModel,
} from "../packages/contracts/study-read.ts";
import { uxDraft } from "../packages/database/ux-draft.ts";
import { unslopDraft } from "../packages/database/unslop-draft.ts";
import { speakingDraft } from "../packages/database/speaking-draft.ts";
import { vocabularyDraft } from "../packages/database/vocabulary-draft.ts";

const app = await local(),
  { db, base } = app;
const errors = [];
let browser;
const publish = async (draft) =>
  db.batch(
    statements(draft, "snapshot-test").map((s) =>
      db.prepare(s.sql).bind(...s.params),
    ),
  );
const pub = createORPCClient(
  new RPCLink({ url: base + "/api/public-rpc", method: "GET" }),
);
const routeSnapshot = "**/api/public-rpc/study/snapshot*";
const getCachedRevision = async (page) =>
  page.evaluate(async () => {
    const request = indexedDB.open("bytey-study-cache");
    return await new Promise((resolve, reject) => {
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains("snapshots")) {
          db.close();
          resolve(null);
          return;
        }
        const get = db
          .transaction("snapshots")
          .objectStore("snapshots")
          .get("active");
        get.onsuccess = () => {
          const rev = get.result?.snapshot?.revision ?? null;
          db.close();
          resolve(rev);
        };
        get.onerror = () => {
          db.close();
          reject(get.error);
        };
      };
    });
  });
const waitCached = async (page, rev) => {
  for (let i = 0; i < 40; i++) {
    if ((await getCachedRevision(page)) === rev) return;
    await new Promise((r) => setTimeout(r, 50));
  }
  throw Error("Snapshot was not persisted: " + rev);
};
const select = async (page, id) => {
  await page
    .getByRole("button", { name: "英语口语", exact: true })
    .first()
    .click();
  await page.getByLabel("搜索口语题").fill(id);
  await page.locator(".speaking-item button").first().click();
  await page.locator(".quiz h1").waitFor();
};
const change = async (baseRev, id, patch, impact = "minor") => {
  const b = await library(db, baseRev),
    e = b.items.find((e) => e.q.id === id);
  await publish(
    plan(b, {
      base: baseRev,
      reason: "snapshot update test",
      changes: [{ id, version: e.version, impact, set: patch }],
    }),
  );
};

try {
  for (const [i, draft] of [
    uxDraft,
    unslopDraft,
    speakingDraft,
    vocabularyDraft,
  ].entries()) {
    const b = await library(db, i + 1);
    await publish(plan(b, draft(b)));
  }
  const current = await pub.study.snapshot({});
  assert.equal(current.revision, 5);
  assert.equal(current.items.length, 232);
  const model = studyModel(current);
  assert.deepEqual(model.manifest, await studyManifest(db, 5));
  assert.deepEqual(model.index, await studyIndex(db, 5));
  assert.equal(model.index.items.length, 227);
  assert.deepEqual(model.entries.E12.voiceVersions, [4]);
  assert.deepEqual(await pub.study.snapshot({ release: 5 }), current);
  assert.equal(
    await pub.study.snapshot({ release: 1 }).then((x) => x.items.length),
    178,
  );
  await assert.rejects(
    pub.study.snapshot({ release: 99999 }),
    (e) => e.status === 404,
  );
  assert(
    !studySnapshotSchema.safeParse({
      ...current,
      items: current.items.filter((e) => e.q.id !== "E12"),
    }).success,
  );
  assert(
    !studySnapshotSchema.safeParse({
      ...current,
      items: [...current.items, current.items[0]],
    }).success,
  );
  console.log(
    "snapshot read contract, 232 rows/227 active, existing manifests/indexes and compatible voice history OK",
  );

  browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN || (await chrome.executablePath()),
    args: ["--no-sandbox"],
  });
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    serviceWorkers: "block",
  });
  page.setDefaultTimeout(12000);
  page.on("pageerror", (e) => errors.push(e.message));
  let snapshots = 0;
  const paths = [];
  page.on("request", (r) => paths.push(new URL(r.url()).pathname));
  await page.route(routeSnapshot, async (route) => {
    snapshots++;
    // Simulate a first non-oRPC edge error. Retry should stay in the skeleton.
    return snapshots === 1
      ? route.fulfill({
          status: 503,
          contentType: "text/html",
          body: "edge unavailable",
        })
      : route.continue();
  });
  await page.goto(base);
  await page.getByRole("button", { name: "层叠与继承" }).waitFor();
  assert.equal(snapshots, 2);
  assert.equal(
    await page.getByText("暂时无法加载，请检查网络。", { exact: true }).count(),
    0,
  );
  await waitCached(page, 5);
  await page.waitForFunction(
    () => !document.querySelector('[aria-label="层叠与继承"]').disabled,
  );
  const initial = paths.length;
  await page.evaluate(() => {
    window.__loadingEvents = 0;
    new MutationObserver(() => {
      if (
        document.querySelector('[data-testid="quiz-skeleton"]') ||
        document.querySelector('[aria-label="正在加载题目列表"]')
      )
        window.__loadingEvents++;
    }).observe(document.body, { subtree: true, childList: true });
  });
  for (const id of ["E12", "X212", "E05"]) {
    await select(page, id);
    await page
      .getByRole("button", { name: "查看参考答案", exact: true })
      .click();
    assert((await page.locator(".vocab-entry").count()) > 0);
    await page.getByRole("button", { name: "退出练习" }).click();
  }
  for (const tab of ["全部题库", "错题复习", "学习成就", "学习路径"])
    await page.getByRole("button", { name: tab, exact: true }).first().click();
  assert.equal(await page.evaluate(() => window.__loadingEvents), 0);
  assert.equal(snapshots, 2, "no new snapshot on page/quiz transitions");
  assert(
    !paths
      .slice(initial)
      .some(
        (x) =>
          /\/study\/(manifest|index|questions)$/.test(x) ||
          /\/assets\/.*\.js$/.test(x),
      ),
  );
  console.log(
    "first temporary 503 auto-recovered; three oral questions + all navigation tabs: no question RPC, JS chunk, or list/quiz skeleton",
  );

  // Warm boot uses IndexedDB even if snapshot/catalog are unavailable.
  await page.unroute(routeSnapshot);
  let blocked = 0;
  const block = async (route) => {
    blocked++;
    return route.abort();
  };
  await page.route(routeSnapshot, block);
  const catalogFail = (route) =>
    route.fulfill({ status: 503, body: "offline" });
  await page.route("**/api/public-rpc/study/catalog*", catalogFail);
  await page.reload();
  await page.getByRole("button", { name: "层叠与继承" }).waitFor();
  await page.waitForFunction(
    () => !document.querySelector('[aria-label="层叠与继承"]').disabled,
  );
  await select(page, "E12");
  assert.equal(blocked, 0);
  const oldPrompt = await page.locator(".quiz h1").textContent();
  await page.unroute(routeSnapshot, block);
  await page.unroute("**/api/public-rpc/study/catalog*", catalogFail);

  // A release during the active question must never replace the prompt or epoch.
  await change(
    5,
    "E12",
    {
      title: "新版沟通 E12",
      en: "New revision question: explain how you verify the layout.",
    },
    "major",
  );
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  assert.equal(await page.locator(".quiz h1").textContent(), oldPrompt);
  assert.equal(await getCachedRevision(page), 5);
  await page.getByRole("button", { name: "退出练习" }).click();
  await page.getByRole("button", { name: /E12 .*新版沟通 E12/ }).waitFor();
  await waitCached(page, 6);
  await page.getByRole("button", { name: /E12 .*新版沟通 E12/ }).click();
  assert.equal(
    await page.locator(".quiz h1").textContent(),
    "New revision question: explain how you verify the layout.",
  );
  await page.getByRole("button", { name: "退出练习" }).click();
  console.log(
    "warm snapshot with network blocked, active quiz pin, background revision swap and atomic persistence OK",
  );

  // Hold a newer candidate, enter a question before the response, and finish.
  await change(
    6,
    "E12",
    { title: "候选版本 E12", en: "Candidate revision prompt." },
    "major",
  );
  let releaseCandidate, started;
  const startedGate = new Promise((r) => (started = r)),
    candidateGate = new Promise((r) => (releaseCandidate = r));
  const candidate = async (route) => {
    started();
    await candidateGate;
    await route.continue();
  };
  await page.route(routeSnapshot, candidate);
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await Promise.race([
    startedGate,
    new Promise((_, r) =>
      setTimeout(() => r(Error("candidate not requested")), 12000),
    ),
  ]);
  try {
    await page.getByRole("button", { name: /E12 .*新版沟通 E12/ }).click();
    assert.equal(
      await page.locator(".quiz h1").textContent(),
      "New revision question: explain how you verify the layout.",
    );
    const candidateResponse = page.waitForResponse(
      (r) => r.url().includes("/study/snapshot") && r.ok(),
    );
    releaseCandidate();
    await candidateResponse;
    assert.equal(
      await page.locator(".quiz h1").textContent(),
      "New revision question: explain how you verify the layout.",
    );
    assert.equal(await getCachedRevision(page), 6);
  } finally {
    releaseCandidate();
  }
  await page.getByRole("button", { name: "退出练习" }).click();
  await page.getByRole("button", { name: /E12 .*候选版本 E12/ }).waitFor();
  await waitCached(page, 7);
  await page.unroute(routeSnapshot, candidate);

  // Storage unavailable: fall back to one network snapshot.
  const deny = await browser.newPage({ serviceWorkers: "block" });
  await deny.addInitScript(() => {
    IDBFactory.prototype.open = function () {
      throw new DOMException("Storage denied", "SecurityError");
    };
  });
  let network = 0;
  deny.on("request", (r) => {
    if (r.url().includes("/study/snapshot")) network++;
  });
  await deny.goto(base);
  await deny.getByRole("button", { name: "层叠与继承" }).waitFor();
  assert.equal(network, 1);
  await deny.close();

  // Failed initial module request should show a recoverable screen, not white.
  const startup = await browser.newPage({ serviceWorkers: "block" });
  const script = /\/assets\/index-[^/]+\.js$/;
  await startup.route(script, (r) => r.abort("failed"));
  await startup.goto(base);
  await startup.getByRole("heading", { name: "应用暂时无法启动" }).waitFor();
  await startup.unroute(script);
  await startup.getByRole("button", { name: "重新加载" }).click();
  await startup.getByRole("button", { name: "层叠与继承" }).waitFor();
  await startup.close();
  console.log("failed initial module fetch shows recovery screen; reload restores study");

  assert.deepEqual(errors, []);
  console.log(
    "in-flight candidate cannot replace active quiz; storage unavailable degrades to network",
  );
} finally {
  await browser?.close();
  await app.mf.dispose();
}
