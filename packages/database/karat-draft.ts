import type { Library, Patch } from "../contracts/bank";
import type { KaratGroup } from "../contracts/karat";
import type { Entry } from "../contracts/schemas";
const difficulty: Record<"easy" | "medium" | "hard", string[]> = {
  easy: [
    "N02",
    "N03",
    "N11",
    "N16",
    "N22",
    "N27",
    "N28",
    "N31",
    "N32",
    "N33",
    "N43",
    "N49",
    "N50",
    "N71",
    "N72",
  ],
  medium: [
    "N01",
    "N04",
    "N05",
    "N06",
    "N07",
    "N08",
    "N10",
    "N12",
    "N13",
    "N14",
    "N15",
    "N17",
    "N18",
    "N21",
    "N23",
    "N24",
    "N25",
    "N26",
    "N29",
    "N30",
    "N34",
    "N35",
    "N36",
    "N37",
    "N38",
    "N39",
    "N40",
    "N41",
    "N42",
    "N44",
    "N45",
    "N46",
    "N47",
    "N48",
    "N51",
    "N52",
    "N53",
    "N54",
    "N55",
    "N56",
    "N57",
    "N58",
    "N60",
    "N61",
    "N63",
    "N65",
    "N66",
    "N67",
    "N69",
    "N70",
    "N73",
    "N74",
    "N75",
    "N76",
    "N77",
    "N78",
    "N79",
    "N81",
    "N82",
    "N85",
    "N86",
  ],
  hard: [
    "N09",
    "N19",
    "N20",
    "N59",
    "N62",
    "N64",
    "N68",
    "N80",
    "N83",
    "N84",
    "N87",
    "N88",
    "N89",
  ],
};
export const focus20 =
  "N64 N02 N04 N08 N11 N14 N18 N68 N20 N23 N28 N29 N34 N47 N54 N58 N59 N88 N60 N84".split(
    " ",
  );
const feedback = new Set([
  ...focus20,
  "N01",
  "N03",
  "N16",
  "N19",
  "N22",
  "N27",
  "N30",
  "N31",
  "N32",
  "N33",
  "N36",
  "N43",
  "N48",
  "N57",
  "N61",
  "N62",
  "N76",
  "N79",
  "N81",
  "N85",
  "N89",
]);
const links: Record<string, string[]> = {
  N33: ["N34"],
  N54: ["Q12-V2"],
  N56: ["N58", "N59"],
  N58: ["N59"],
  N75: ["N59", "N84"],
  N88: ["N89"],
  T01: ["N04"],
  T02: ["N44"],
  T03: ["N48"],
  T04: ["N59"],
  T09: ["N23"],
  T10: ["N37"],
  T11: ["N36"],
  T12: ["N58"],
};
const extension: Record<string, string> = {
  N33: "函数调用时同步执行到首个 await、return 或 throw。",
  N54: "在闭包中暴露 cancel，清除 timer 并清理引用；测试取消后不执行。",
  N56: "分别处理无结果和请求失败的 UI 状态。",
  N58: "只传 query，使用请求序号防止旧响应覆盖新结果。",
  N75: "组合 timeout、abort 和 request generation guard。",
  N88: "本地仅筛当前页会漏其他页的匹配；若要求全局筛选，将 OS/price 交给 API（或明确取全数据），重置 cursor 与 generation。",
};
const product =
  "N58 N59 N76 N54 N84 N79 N81 N88 N60 N61 N85 N62 N87 N86 N89 N47 N48 N56 N57 N83".split(
    " ",
  );
export function karatDraft(before: Library): Patch {
  const active = before.items.filter((e) => !before.archived?.includes(e.q.id));
  const ids = new Set(active.map((e) => e.q.id));
  const groups: Record<KaratGroup, string[]> = {
    "html-css": [
      ...focus20.filter(
        (id) => Number(id.slice(1)) <= 32 || ["N64", "N68"].includes(id),
      ),
      ...active
        .filter(
          (e) =>
            /^N(?:0[1-9]|[12]\d|3[0-2]|6[4-9]|7[0-3])$/.test(e.q.id) ||
            /^Q19(?:-|$)/.test(e.q.id) ||
            e.q.topics?.some(
              (t) => t.includes("无障碍") || t === "语义化 HTML",
            ),
        )
        .map((e) => e.q.id),
    ],
    "native-js": [
      ...product,
      ...active
        .filter(
          (e) =>
            /^Q(?:08|11)(?:-|$)/.test(e.q.id) ||
            (/^N/.test(e.q.id) &&
              e.q.topics?.some((t) =>
                ["JavaScript 核心", "浏览器与数据", "产品搜索实战"].includes(t),
              )),
        )
        .map((e) => e.q.id),
    ],
    react: [
      "Q01",
      "Q04",
      "Q18",
      "Q03",
      "Q02",
      "Q05",
      "Q06",
      "Q17",
      "Q12",
      ...active
        .filter(
          (e) =>
            /^Q/.test(e.q.id) && !/^Q(?:08|11|13|14|15|19)(?:-|$)/.test(e.q.id),
        )
        .map((e) => e.q.id),
    ],
    debug: [
      "N18",
      "N20",
      "N84",
      "N60",
      "N62",
      "N87",
      "N86",
      "Q02",
      "Q05",
      "Q06",
      ...active.filter((e) => e.q.taskType === "debug").map((e) => e.q.id),
    ],
    communication: active
      .filter((e) => e.q.speaking && e.q.speaking.category !== "experience")
      .sort(
        (a, b) =>
          Number(b.q.speaking?.category === "communication") -
          Number(a.q.speaking?.category === "communication"),
      )
      .map((e) => e.q.id),
    projects: active
      .filter((e) => e.q.speaking?.category === "experience")
      .map((e) => e.q.id),
  };
  for (const k of Object.keys(groups) as KaratGroup[])
    groups[k] = [...new Set(groups[k])].filter((id) => ids.has(id));
  const changes: Patch["changes"] = [];
  for (const { q, version } of active) {
    const id = q.id,
      set: Patch["changes"][number]["set"] = {};
    const ranked = Object.entries(groups).flatMap(([k, list]) =>
      list.includes(id)
        ? [{ id: k as KaratGroup, rank: list.indexOf(id) + 1 }]
        : [],
    );
    if (ranked.length)
      set.karat = {
        groups: ranked,
        evidence: feedback.has(id)
          ? "personal-feedback"
          : q.kind === "A" || q.kind === "B"
            ? "source-aligned"
            : "practice",
      };
    for (const key of Object.keys(difficulty) as (keyof typeof difficulty)[])
      if (difficulty[key].includes(id) && q.difficulty !== key)
        set.difficulty = key;
    const refs: NonNullable<Entry["q"]["related"]> = (links[id] ?? [])
      .filter((r) => ids.has(r))
      .map((r) => ({
        id: r,
        relation: ["N58", "N88"].includes(id) ? "next" : "related",
      }));
    if (/^Q\d+(?:-V\d+)?$/.test(id)) {
      const base = id.split("-V")[0];
      for (const other of ids)
        if (
          other !== id &&
          (other === base || other.startsWith(base + "-V")) &&
          !refs.some((r) => r.id === other)
        )
          refs.push({ id: other, relation: "variant" });
    }
    if (refs.length) set.related = refs;
    if (links[id]) set.extension = extension[id] ?? "";
    if (q.follow.trim()) {
      const match = q.follow.trim().match(/^(.*?[?？])\s*(.*)$/s);
      if (match) {
        const rest = match[2].trim();
        set.followUps = [
          {
            question: rest && /[?？]/.test(rest) ? q.follow.trim() : match[1],
            ...(rest && !/[?？]/.test(rest) ? { answer: rest } : {}),
          },
        ];
        // These existing answer notes were checked against the source document.
        if (
          extension[id] &&
          ["N33", "N54", "N56", "N58", "N75", "N88"].includes(id)
        ) {
          set.followUps[0].answer = extension[id];
          set.extension = "";
        }
        if (["N64", "N59"].includes(id) && q.extra) {
          set.followUps[0].answer = q.extra;
          set.extension = "";
        }
      }
    }
    if (Object.keys(set).length)
      changes.push({ id, version, impact: "minor", set });
  }
  return {
    base: before.revision,
    reason: "Karat 专项训练、关联练习与文档难度对齐（不修改主答案）",
    changes,
  };
}
