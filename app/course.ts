import bank from "./bank.json";
export type Card = (typeof bank)[number];
export const cards: Record<string, Card> = Object.fromEntries(
  bank.map((c) => [c.id, c]),
);
const groups = [
  [
    "HTML 与 CSS 基础",
    "层叠与继承",
    "盒模型",
    "布局与显示",
    "定位与滚动",
    "语义化 HTML",
  ],
  [
    "JavaScript 核心",
    "执行顺序",
    "Promise",
    "DOM 事件",
    "Fetch 与异常",
    "搜索与渲染",
  ],
  [
    "CSS 进阶阅读",
    "选择器",
    "层叠与变量",
    "尺寸与布局",
    "定位排错",
    "表单与语义",
  ],
  [
    "浏览器与数据",
    "异步流程",
    "DOM 操作",
    "数组与闭包",
    "安全与测试",
    "渲染与排错",
  ],
  [
    "产品搜索实战",
    "搜索列表",
    "并发与竞态",
    "筛选与分页",
    "无障碍与安全",
    "组件与测试",
  ],
  [
    "英文技术沟通",
    "澄清需求",
    "解释 CSS",
    "异步沟通",
    "排错与验证",
    "项目表达",
  ],
  [
    "React 与项目",
    "状态与渲染",
    "数据与组件",
    "性能与调试",
    "综合面试",
    "React 19 进阶",
  ],
  [
    "面试变体训练",
    "状态与副作用",
    "调试与设计",
    "异步与性能",
    "算法与改造",
    "组件与布局",
  ],
];
const used = new Set<string>();
const split = (s: string) => s.split(" ").filter(Boolean);
function add(ids: string[]) {
  ids.forEach((i) => {
    if (!cards[i] || used.has(i)) throw new Error(i);
    used.add(i);
  });
  return ids;
}
const plan = [
  [
    "T01 N02 N01 N04",
    "N11 N12 N13 N14",
    "T09 N24 N25 N26",
    "T08 N15 N21 N68",
    "T07 N29 N31 N73",
  ],
  [
    "N33 T11 N34 N36",
    "T10 N35 N38 N53",
    "N44 T02 N46 N43",
    "T03 N48 N52 N77",
    "T06 T04 T05 T12",
  ],
  [
    "N03 N05 N06 N07",
    "N08 N09 N10 N64 N65",
    "N22 N23 N66 N67 N70 N71",
    "N16 N17 N18 N19 N20 N69",
    "N27 N28 N30 N32 N72",
  ],
  [
    "N37 N39 N40 N41 N42 N74 N75 N76",
    "N45 N47 N78",
    "N49 N50 N51",
    "N60 N61 N63",
    "N86 N87",
  ],
  [
    "N56 N57 N58",
    "N54 N55 N59 N84",
    "N79 N81 N88 N89",
    "N83 N85",
    "N62 N80 N82",
  ],
  [
    "E01 E05 E06",
    "E02 E03 E04",
    "E07 E08 E09",
    "E10 E11 E12 E13",
    "Q13 Q13-V1 Q13-V2",
  ],
  [
    "Q01 Q04 Q06 Q16 Q17",
    "Q02 Q03 Q08 Q09 Q18",
    "Q05 Q07 Q10 Q11 Q12",
    "Q14 Q15 Q19 Q20 Q21",
    "Q22 Q23 Q24 Q25 Q26",
  ],
  ["01 02 03 04", "05 06 07 08", "09 10 11 12", "14 15 16", "17 18 19"].map(
    (s) =>
      split(s)
        .flatMap((x) => ["Q" + x + "-V1", "Q" + x + "-V2"])
        .join(" "),
  ),
];
export const units = groups.map(([name, ...titles], i) => ({
  name,
  lessons: titles.map((title, j) => ({ title, ids: add(split(plan[i][j])) })),
}));
if (used.size !== bank.length) throw Error("Incomplete course");
export const all = [...used];
export const priority = split(
  "N64 N02 N04 N08 N11 N14 N18 N68 N20 N23 N28 N29 N34 N47 N54 N58 N59 N88 N60 N84",
);
export const phrases = all.filter((i) => i.startsWith("E"));
export const sources: Record<string, string> = {
  A: "候选人回忆 · 示例重建",
  B: "公开题库 · 题意转述",
  C: "改编练习",
  D: "模拟练习",
};
export const init = {
  done: [] as string[],
  wrong: [] as string[],
  saved: [] as string[],
  claimed: [] as number[],
  unit: 0,
  days: {} as Record<string, { xp: number; n: number; voice: number }>,
  goal: 50,
};
export type Progress = typeof init;
export function date(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join("-");
}
export function streak(p: Progress) {
  let i = p.days[date()] ? 0 : 1,
    n = 0;
  while (p.days[date(-i++)]) n++;
  return n;
}
export function toggle(a: string[], id: string, on = !a.includes(id)) {
  return [...a.filter((x) => x !== id), ...(on ? [id] : [])];
}

export const versions: Record<string, number> = {};
export function installUpdates(entries: import("../shared/contracts").Entry[]) {
  for (const { q, version, slot } of entries) {
    if (version <= (versions[q.id] || 0)) continue;
    if (!cards[q.id]) {
      units[Math.floor(slot / 5)].lessons[slot % 5].ids.push(q.id);
      all.push(q.id);
    }
    versions[q.id] = version;
    cards[q.id] = q as Card;
  }
}
