// Generates a reviewable bank patch for the initial 3.1 rollout. It is not a
// runtime classifier or a separate AI CLI. Existing published content is immutable.
import type { Library, Patch } from "../contracts/bank";
import {
  language,
  type QuestionType,
  type CodeLanguage,
} from "../contracts/question";
import type { Entry } from "../contracts/contracts";

const speaking = new Set(["Q13", "Q13-V1", "Q13-V2"]);
const coding = new Set([
  "Q03",
  "Q08",
  "Q12",
  "Q12-V2",
  "Q14",
  "Q14-V1",
  "Q20",
  "Q25",
  "N27",
  "N32",
  "N40",
  "N49",
  "N50",
  "N51",
  "N54",
  "N55",
  "N56",
  "N57",
  "N58",
  "N59",
  "N70",
  "N71",
  "N72",
  "N74",
  "N75",
  "N76",
  "N78",
  "N79",
  "N80",
  "N81",
  "N82",
  "N83",
  "N85",
  "N88",
  "N89",
]);
const debug = new Set([
  "Q02",
  "Q02-V1",
  "Q02-V2",
  "Q05",
  "Q05-V1",
  "Q06",
  "Q07",
  "Q07-V1",
  "Q07-V2",
  "Q10",
  "Q10-V2",
  "Q22",
  "Q24",
  "N18",
  "N19",
  "N20",
  "N30",
  "N41",
  "N60",
  "N63",
  "N67",
  "N84",
  "N86",
  "N87",
]);
const design = new Set([
  "Q03-V1",
  "Q03-V2",
  "Q08-V2",
  "Q09",
  "Q09-V1",
  "Q09-V2",
  "Q10-V1",
  "Q16",
  "Q18",
  "Q18-V1",
  "Q18-V2",
  "Q19",
  "Q19-V1",
  "Q19-V2",
  "Q21",
  "Q23",
  "Q26",
]);
const jsVerify = new Set([
  "Q11",
  "Q11-V1",
  "Q11-V2",
  "N33",
  "N34",
  "N35",
  "N36",
  "N37",
  "N38",
  "N39",
  "N42",
  "N52",
  "N53",
  "T11",
]);
const htmlVerify = new Set([
  "T01",
  "N01",
  "N02",
  "N03",
  "N04",
  "N05",
  "N06",
  "N07",
  "N08",
  "N09",
  "N10",
  "N11",
  "N12",
  "N13",
  "N15",
  "N16",
  "N17",
  "N21",
  "N22",
  "N23",
  "N24",
  "N25",
  "N26",
  "N31",
  "N64",
  "N65",
  "N66",
  "N68",
  "N69",
]);
const fixes: Record<string, Partial<Entry["q"]>> = {
  T01: {
    feedback: {
      summary: "Green / Orange / Red",
      steps: [
        "父元素 .box 的 color: red !important 只在父元素自己的层叠中参与比较。",
        "h2 和 p 各自存在直接声明，分别显示 green 与 orange。",
        "span 没有直接 color 声明，继承父元素 red。",
      ],
      distractors: [
        {
          option: "Green / Orange / Blue",
          reason: "span 没有任何 blue 声明，也没有蓝色的父元素值。 ",
        },
        {
          option: "Red / Red / Red",
          reason: "important 不会让继承值战胜子元素的直接声明。",
        },
      ],
    },
  },
  N01: {
    feedback: {
      summary: "Purple。#msg 获胜。",
      steps: [
        "p.note 的 specificity 为 (0,1,1)。",
        "#msg 的 specificity 为 (1,0,0)。",
        ".wrap p[data-x] 的 specificity 为 (0,2,1)。同一层、来源、重要性和上下文下，从 ID 列开始比较。",
      ],
      distractors: [
        { option: "Red", reason: "p.note 没有 ID 选择器，权重低于 #msg。" },
        {
          option: "Orange",
          reason: "两个 class/attribute 权重仍不能超过一个 ID 权重。",
        },
      ],
    },
  },
  N02: {
    feedback: {
      summary: "Red。作者 important 声明优先。",
      steps: [
        "#n 的普通声明为 blue；普通内联声明为 purple。",
        ".note 的 red 声明使用 !important。",
        "在作者来源中，important 声明高于普通内联声明。",
      ],
      distractors: [
        {
          option: "Blue",
          reason: "ID 普通声明不能超过同来源的 important 声明。",
        },
        {
          option: "Purple",
          reason: "普通 inline style 不能覆盖作者 important 声明。",
        },
      ],
    },
  },
  T11: {
    feedback: {
      summary: "A C E G D F B",
      steps: [
        "同步执行先输出 A，注册 timer B，进入 run 输出 C，await 后续排入微任务。",
        "同步输出 E，注册微任务 F，再输出 G。",
        "先执行 D、F 两个微任务，最后执行 timer B。",
      ],
      distractors: [
        {
          option: "A C D E G F B",
          reason: "await 之后不会在当前同步段立即续行。",
        },
        {
          option: "A C E G B D F",
          reason: "当前同步段结束后先清空微任务队列，再运行计时器任务。",
        },
      ],
    },
  },

  Q01: {
    en: "A request button starts with pending = 0 and completed = 0. Two clicks start two requests before either finishes, and both requests succeed. Predict the counters after each start and completion. How would you keep them correct?",
  },
  "Q01-V1": {
    en: "The following handler runs once when n is 0. What does it log, and what state is committed after the update queue is processed? What changes if the first update uses a functional updater?",
    code: "// React component: const [n, setN] = useState(0);\nfunction handleClick() {\n  setN(n + 5);\n  setN(x => x + 1);\n  setN(42);\n  console.log(n);\n}",
    codeLanguage: "jsx",
  },
  Q05: {
    en: "Every row in a React table re-renders whenever the filter input changes. The dataset is fixed. What would you measure before optimizing, and how would you decide whether memoization is justified?",
  },
  Q15: {
    en: "Consider a binary tree with n nodes, height h, and maximum width w. Compare recursive DFS with queue-based BFS. For a general graph with V vertices and E edges, what are the time and space costs when using a Map or Set to track visits?",
  },
  Q23: {
    en: "In a React 19 shopping cart, two requests set the same product's absolute quantity; the later request completes first. What does a transition guarantee, what does it not guarantee, and how would you enforce the latest user intent?",
  },
};
export function uxDraft(lib: Library): Patch {
  const tags = new Map<string, string[]>();
  for (const unit of lib.units)
    for (const lesson of unit.lessons)
      for (const id of lesson.ids) tags.set(id, [unit.name, lesson.title]);
  return {
    base: lib.revision,
    reason:
      "3.1 preliminary question types, verified preview allowlists and explicit missing-context fixes",
    changes: lib.items.flatMap(({ q, version }) => {
      if (q.questionType) return []; // never overwrite an already-reviewed classification
      const corrected = { ...q, ...fixes[q.id] };
      let type: QuestionType = q.options?.length
        ? q.code
          ? "code-reading"
          : "choice"
        : /^E\d/.test(q.id) || speaking.has(q.id)
          ? "speaking"
          : coding.has(q.id)
            ? "coding"
            : debug.has(q.id)
              ? "debug"
              : design.has(q.id)
                ? "system-design"
                : corrected.code ||
                    ["Q01", "Q01-V1", "Q04", "Q04-V1", "Q16-V1"].includes(q.id)
                  ? "code-reading"
                  : "technical-qa";
      let lang: CodeLanguage =
        corrected.codeLanguage ??
        (htmlVerify.has(q.id)
          ? "html"
          : jsVerify.has(q.id)
            ? "javascript"
            : language(corrected.code));
      const verification =
        type === "code-reading" && htmlVerify.has(q.id)
          ? "html"
          : type === "code-reading" && jsVerify.has(q.id)
            ? "javascript"
            : undefined;
      return [
        {
          id: q.id,
          version,
          impact: "minor" as const,
          set: {
            ...fixes[q.id],
            questionType: type,
            topics: tags.get(q.id) ?? [],
            ...(corrected.code ? { codeLanguage: lang } : {}),
            ...(verification ? { verification } : {}),
          },
        },
      ];
    }),
  };
}
