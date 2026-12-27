import { ArrowLeft, ArrowRight, Clock, Target } from "lucide-react";
import type {
  StudyIndex,
  StudyManifest,
} from "../../../../../packages/contracts/study-read";
import type { Study } from "../../../../../packages/contracts/study";
import {
  evidenceLabels,
  karatGroups,
  type KaratGroup,
} from "../../../../../packages/contracts/karat";
import {
  taskTypeLabels,
  taskFromLegacy,
} from "../../../../../packages/contracts/question";
type Props = {
  index: StudyIndex;
  manifest: StudyManifest;
  p: Study;
  ready: boolean;
  launch: (ids: string[], name: string) => void;
  back: () => void;
  group: KaratGroup | "focus" | "mock";
  select: (g: KaratGroup | "focus" | "mock") => void;
};
export function KaratPanel({
  index,
  manifest,
  p,
  ready,
  launch,
  back,
  group,
  select,
}: Props) {
  const cards = Object.fromEntries(index.items.map((q) => [q.id, q]));
  const ordered = (g: KaratGroup) =>
    index.items
      .filter((q) => q.karat?.groups.some((x) => x.id === g))
      .sort(
        (a, b) =>
          a.karat!.groups.find((x) => x.id === g)!.rank -
          b.karat!.groups.find((x) => x.id === g)!.rank,
      )
      .map((q) => q.id);
  const focus = manifest.priority.filter((id) => cards[id]);
  const stages = [
    {
      title: "1. 基础 DOM / API",
      min: 5,
      ids: ["N27", "N28", "N43", "N58"],
      requirement:
        "Build a search input and an unordered list without a framework. The API is provided on window.",
      check: "澄清 Promise 数据形状；label、input、初始列表。",
    },
    {
      title: "2. 数据转换与展示",
      min: 7,
      ids: ["N50", "N57", "N60"],
      requirement:
        "Inspect the API response and render the product name and formatted price.",
      check: "读取 items，处理合法的 0 价格，使用 textContent。",
    },
    {
      title: "3. 搜索及 UI 状态",
      min: 8,
      ids: ["N47", "N48", "N58"],
      requirement:
        "Search on every input event and handle loading, no matches, and failures.",
      check: "空查询、加载、无结果、错误与重试。",
    },
    {
      title: "4. 修复请求竞态",
      min: 8,
      ids: ["N59", "N62"],
      requirement:
        "The server is slow. A previous search sometimes overwrites the latest results. Can you fix it?",
      check: "受控 Promise 复现乱序，保护成功、失败和 finally。",
    },
    {
      title: "5. 防抖与节流",
      min: 7,
      ids: ["N54", "N55", "N59"],
      requirement:
        "Reduce unnecessary requests when users type quickly. Explain debounce versus throttle.",
      check: "解释 trailing debounce，避免旧结果在等待期间写入。",
    },
    {
      title: "6. 安全与无障碍",
      min: 7,
      ids: ["N28", "N30", "N60", "N61"],
      requirement:
        "If supported, cancel previous requests. Render untrusted names safely and review accessibility.",
      check: "保留请求 token；清理监听和计时器；键盘、焦点和 IME。",
    },
    {
      title: "7. 测试与 Code Review",
      min: 8,
      ids: ["N62", "N63"],
      requirement:
        "Show me how you would test these behaviors. Review your code and explain limitations.",
      check: "正常、空、错误、0 价格、快输、旧响应和销毁；可控 Promise。",
    },
  ].map((s) => ({ ...s, ids: s.ids.filter((id) => cards[id]) }));
  const list =
    group === "focus"
      ? focus
      : group === "mock"
        ? [...new Set(stages.flatMap((s) => s.ids))]
        : ordered(group);
  const label =
    group === "focus"
      ? "Karat · 重点 20"
      : group === "mock"
        ? "Karat · 产品搜索 50 分钟自测"
        : karatGroups.find((g) => g.id === group)!.title;
  const left = list.filter((id) => !p.done.includes(id));
  const weak = list
    .filter(
      (id) =>
        p.wrong.includes(id) ||
        (p.review?.[id]?.due ?? Infinity) <= Date.now() ||
        !p.done.includes(id),
    )
    .sort((a, b) => Number(p.wrong.includes(b)) - Number(p.wrong.includes(a)));
  const mastered = list.length - left.length;
  return (
    <section className="karat-panel">
      <button className="link" onClick={back}>
        <ArrowLeft size={18} /> 返回全部题库
      </button>
      <header>
        <h1>Karat 专项</h1>
        <p className="sub">
          围绕汇丰前端面试反馈考点、准备文档与公开资料编排，非官方真题保证。
        </p>
      </header>
      <div className="karat-overview">
        <Target size={24} />
        <div>
          <b>
            重点 20 · {focus.filter((id) => p.done.includes(id)).length}/
            {focus.length} 已掌握
          </b>
          <p>直接答题与闯关共用掌握度，跟读单独记录。</p>
        </div>
      </div>
      <div
        className="speaking-categories"
        role="group"
        aria-label="专项训练路径"
      >
        <button
          aria-pressed={group === "focus"}
          onClick={() => select("focus")}
        >
          重点 20
        </button>
        {karatGroups.map((g) => (
          <button
            key={g.id}
            aria-pressed={group === g.id}
            onClick={() => select(g.id)}
          >
            {g.title} <span>{ordered(g.id).length}</span>
          </button>
        ))}
        <button aria-pressed={group === "mock"} onClick={() => select("mock")}>
          50 分钟自测
        </button>
      </div>
      <h2>{label}</h2>
      {group !== "focus" && group !== "mock" && (
        <p className="sub">
          {karatGroups.find((g) => g.id === group)?.description}
        </p>
      )}
      {group === "mock" ? (
        <>
          <p className="sub">
            按面试准备文档的七阶段 Product Search
            脚本练习。建议自行计时，不代表官方流程或自动评分。
          </p>
          {stages.map((s) => (
            <article className="karat-stage" key={s.title}>
              <div className="row">
                <b>{s.title}</b>
                <span>
                  <Clock size={15} /> {s.min} 分钟
                </span>
              </div>
              <p lang="en">{s.requirement}</p>
              <p className="sub">验证：{s.check}</p>
              <p>
                {s.ids.filter((id) => p.done.includes(id)).length}/
                {s.ids.length} 已掌握
              </p>
              <button
                className="link"
                disabled={!ready || !s.ids.length}
                onClick={() => launch(s.ids, s.title)}
              >
                开始此阶段 <ArrowRight size={16} />
              </button>
            </article>
          ))}
        </>
      ) : (
        <>
          <p className="sub">
            {mastered}/{list.length} 已掌握
          </p>
          <div className="karat-actions">
            <button
              className="cta"
              disabled={!ready || !list.length}
              onClick={() => launch(left.length ? left : list, label)}
            >
              {left.length && mastered
                ? "继续训练"
                : mastered === list.length
                  ? "重新练习"
                  : "开始训练"}
            </button>
            <button
              className="cta secondary"
              disabled={!ready || !weak.length}
              onClick={() => launch(weak.slice(0, 10), label + " · 薄弱题")}
            >
              练薄弱题
            </button>
          </div>
        </>
      )}
      {group !== "mock" &&
        list.map((id) => {
          const q = cards[id];
          return (
            <article className="item" key={id}>
              <button disabled={!ready} onClick={() => launch([id], q.title)}>
                <small>
                  {id} ·{" "}
                  {
                    taskTypeLabels[
                      q.taskType ??
                        taskFromLegacy(q.questionType ?? "technical-qa")
                    ]
                  }
                  {q.karat ? " · " + evidenceLabels[q.karat.evidence] : ""}
                  {p.done.includes(id)
                    ? " · 已掌握"
                    : p.wrong.includes(id)
                      ? " · 待复习"
                      : ""}
                </small>
                <b>{q.title}</b>
              </button>
              <ArrowRight size={18} />
            </article>
          );
        })}
    </section>
  );
}
