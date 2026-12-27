import { useState, useEffect } from "react";
import {
  Shuffle,
  ArrowRight,
  Bookmark,
  Mic,
  Ellipsis,
  ChevronRight,
} from "lucide-react";
import type {
  StudyManifest,
  StudyIndex,
} from "../../../../../packages/contracts/study-read";
import type { Mode } from "../../../../../packages/contracts/speaking";
import type { Study } from "../../../../../packages/contracts/study";
import { shuffled } from "../../lib/course";
import {
  ListControls,
  SearchField,
  FilterField,
} from "../../components/list-controls";
import {
  defaultQuestionFilters,
  type QuestionFilters,
} from "./question-filters";
import { ListSkeleton } from "../../components/home-skeleton";
import { KaratPanel } from "./karat-panel";
import { SpeakingCatalog } from "../speaking/speaking-catalog";
import {
  taskTypeLabels,
  taskTypeSchema,
  answerModeLabels,
  answerModeSchema,
  taskFromLegacy,
  modeFromLegacy,
  type TaskType,
  type AnswerMode,
} from "../../../../../packages/contracts/question";
const nav = ["学习路径", "全部题库", "错题复习", "英语口语", "学习成就"];
const panda = "/panda.webp";
type Props = {
  manifest: StudyManifest;
  index: StudyIndex;
  page: number;
  p: Study;
  ready: boolean;
  progressError: boolean;
  retryProgress: () => void;
  query: string;
  find: (s: string) => void;
  filter: string;
  select: (s: string) => void;
  bankFilters: QuestionFilters;
  setBankFilters: (f: QuestionFilters) => void;
  karatGroup:
    | import("../../../../../packages/contracts/karat").KaratGroup
    | "focus"
    | "mock";
  setKaratGroup: (
    g:
      | import("../../../../../packages/contracts/karat").KaratGroup
      | "focus"
      | "mock",
  ) => void;
  oralCategory:
    | import("../../../../../packages/contracts/speaking-question").SpeakingCategory
    | "";
  setOralCategory: (
    c:
      | import("../../../../../packages/contracts/speaking-question").SpeakingCategory
      | "",
  ) => void;
  oralTopic: string;
  setOralTopic: (t: string) => void;
  voiceMode: Mode;
  setVoiceMode: (mode: Mode) => void;
  goto: (page: number, filter?: string) => void;
  launch: (ids: string[], name: string, oral?: boolean, mode?: Mode) => void;
  save: (id: string) => void;
};
export default function QuestionList({
  manifest,
  index: data,
  page,
  p,
  ready,
  progressError,
  retryProgress,
  query,
  find,
  filter,
  select,
  bankFilters,
  setBankFilters,
  karatGroup,
  setKaratGroup,
  oralCategory,
  setOralCategory,
  oralTopic,
  setOralTopic,
  voiceMode,
  setVoiceMode,
  goto,
  launch,
  save,
}: Props) {
  const cards = Object.fromEntries(data.items.map((q) => [q.id, q]));
  const { units, priority, phrases } = manifest;
  const all = units.flatMap((u) => u.lessons.flatMap((l) => l.ids));
  const [visible, setVisible] = useState(50);
  const { type: typeFilter, mode: modeFilter, topic, difficulty } = bankFilters;
  const updateFilters = (filter: Partial<QuestionFilters>) =>
    setBankFilters({ ...bankFilters, ...filter });
  const [actions, setActions] = useState("");
  const resetFilters = () => {
    select("全部");
    setBankFilters(defaultQuestionFilters);
  };
  const activeFilters =
    Number(filter !== "全部") +
    Object.values(bankFilters).filter(Boolean).length;
  const legacy = (id: string) =>
    cards[id].questionType ??
    (cards[id].single
      ? "choice"
      : /^E\d|^Q13(?:-|$)/.test(id)
        ? "speaking"
        : "technical-qa");
  const typeOf = (id: string) =>
    cards[id].taskType ?? taskFromLegacy(legacy(id));
  const modeOf = (id: string) =>
    cards[id].answerMode ?? modeFromLegacy(legacy(id), cards[id].single);
  const topics = [...new Set(data.items.flatMap((q) => q.topics ?? []))].sort(
    (a, b) => a.localeCompare(b, "zh"),
  );
  useEffect(() => {
    setVisible(50);
    setActions("");
  }, [page, query, filter, typeFilter, modeFilter, topic, difficulty]);
  if (page === 3) {
    const dedicated = [...new Set([...phrases, ...all])]
      .filter((id) => cards[id] && modeOf(id) === "voice")
      .map((id) => cards[id]);
    return (
      <SpeakingCatalog
        items={dedicated}
        p={p}
        ready={ready}
        query={query}
        find={find}
        category={oralCategory}
        setCategory={setOralCategory}
        topic={oralTopic}
        setTopic={setOralTopic}
        mode={voiceMode}
        choose={setVoiceMode}
        launch={launch}
        save={save}
      />
    );
  }
  if (page === 1 && filter === "Karat 专项")
    return (
      <KaratPanel
        index={data}
        manifest={manifest}
        p={p}
        ready={ready}
        launch={launch}
        back={() => goto(1)}
        group={karatGroup}
        select={setKaratGroup}
      />
    );
  if (!ready && (page === 2 || filter === "收藏" || filter === "已掌握"))
    return progressError ? (
      <section className="region-error">
        <p>学习进度暂时无法加载。</p>
        <button className="link" onClick={retryProgress}>
          重试
        </button>
      </section>
    ) : (
      <ListSkeleton />
    );
  const matches = (
    page === 2
      ? p.wrong
      : filter === "收藏"
        ? p.saved
        : filter === "重点 20"
          ? priority
          : all
  )
    .filter((i) => !!cards[i])
    .filter(
      (i) =>
        (filter === "全部" ||
          filter === "收藏" ||
          filter === "重点 20" ||
          (filter === "已掌握" && p.done.includes(i)) ||
          (filter === "单选" && cards[i].single) ||
          (filter === "P0" && cards[i].p === "P0") ||
          units
            .find((u) => u.name === filter)
            ?.lessons.some((l) => l.ids.includes(i))) &&
        [
          i,
          cards[i].title,
          cards[i].en,
          cards[i].zh,
          ...(cards[i].topics ?? []),
        ]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    );
  const matchedFilters =
    page === 1
      ? matches.filter(
          (id) =>
            (!typeFilter || typeOf(id) === typeFilter) &&
            (!modeFilter || modeOf(id) === modeFilter) &&
            (!topic || cards[id].topics?.includes(topic)) &&
            (!difficulty ||
              (difficulty === "unrated"
                ? !cards[id].difficulty
                : cards[id].difficulty === difficulty)),
        )
      : matches;
  const exact = query.trim().toLowerCase();
  const filtered = [...matchedFilters].sort(
    (a, b) =>
      Number(b.toLowerCase() === exact) - Number(a.toLowerCase() === exact),
  );
  return (
    <>
      <h1>{nav[page]}</h1>
      {page === 1 && (
        <button
          className="karat-entry compact"
          onClick={() => goto(1, "Karat 专项")}
        >
          <b>Karat 专项训练</b>
          <ChevronRight size={20} />
        </button>
      )}
      <ListControls
        search={<SearchField value={query} onChange={find} />}
        active={page === 1 ? activeFilters : 0}
        reset={resetFilters}
        filter={
          page === 1 ? (
            <>
              <FilterField label="题目范围">
                <select
                  value={filter}
                  onChange={(e) => select(e.target.value)}
                  aria-label="题目范围"
                >
                  {[
                    ["全部", "全部题目"],
                    ["重点 20", "重点 20"],
                    ["收藏", "已收藏"],
                    ["P0", "高优先级（P0）"],
                    ["已掌握", "已掌握"],
                    ["单选", "单选题"],
                  ].map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                  <optgroup label="按单元">
                    {units.map((u) => (
                      <option key={u.name}>{u.name}</option>
                    ))}
                  </optgroup>
                </select>
              </FilterField>
              <FilterField label="题型">
                <select
                  aria-label="考察方式"
                  value={typeFilter}
                  onChange={(e) =>
                    updateFilters({ type: e.target.value as TaskType | "" })
                  }
                >
                  <option value="">全部</option>
                  {taskTypeSchema.options.map((t) => (
                    <option key={t} value={t}>
                      {taskTypeLabels[t]}
                    </option>
                  ))}
                </select>
              </FilterField>
              <FilterField label="作答方式">
                <select
                  aria-label="作答方式"
                  value={modeFilter}
                  onChange={(e) =>
                    updateFilters({ mode: e.target.value as AnswerMode | "" })
                  }
                >
                  <option value="">全部</option>
                  {answerModeSchema.options.map((m) => (
                    <option key={m} value={m}>
                      {answerModeLabels[m]}
                    </option>
                  ))}
                </select>
              </FilterField>
              <FilterField label="知识点">
                <select
                  aria-label="知识点"
                  value={topic}
                  onChange={(e) => updateFilters({ topic: e.target.value })}
                >
                  <option value="">全部</option>
                  {topics.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </FilterField>
              <FilterField label="难度">
                <select
                  aria-label="难度"
                  value={difficulty}
                  onChange={(e) =>
                    updateFilters({ difficulty: e.target.value })
                  }
                >
                  <option value="">全部</option>
                  <option value="easy">简单</option>
                  <option value="medium">中等</option>
                  <option value="hard">困难</option>
                  <option value="unrated">未标注</option>
                </select>
              </FilterField>
            </>
          ) : undefined
        }
      />
      <div className="list-result-row">
        <b>共 {filtered.length} 题</b>
        {filtered.length > 0 && (
          <button
            className="link"
            disabled={!ready}
            onClick={() => launch(shuffled(filtered).slice(0, 5), nav[page])}
          >
            <Shuffle size={17} /> 随机练 {Math.min(5, filtered.length)} 题
          </button>
        )}
      </div>
      {filtered.length === 0 && (
        <div className="empty">
          <img src={panda} alt="" />
          <h2>
            {query
              ? "没有找到匹配题目"
              : page === 2
                ? "暂时没有错题"
                : filter === "收藏"
                  ? "还没有收藏题目"
                  : "暂无记录"}
          </h2>
          {page === 1 && (query || activeFilters) ? (
            <button
              className="link"
              onClick={() => {
                find("");
                resetFilters();
              }}
            >
              清除筛选
            </button>
          ) : (
            <button className="link" onClick={() => goto(0)}>
              去学习 <ArrowRight />
            </button>
          )}
        </div>
      )}
      {filtered.slice(0, visible).map((id) => (
        <article className="bank-item" key={id}>
          <div className="item">
            <button
              disabled={!ready}
              onClick={() => launch([id], cards[id].title)}
            >
              <small>
                {id} · {taskTypeLabels[typeOf(id)]}
                {cards[id].difficulty
                  ? " · " +
                    { easy: "简单", medium: "中等", hard: "困难" }[
                      cards[id].difficulty!
                    ]
                  : ""}
                {p.done.includes(id) ? " · 已掌握" : ""}
              </small>
              <b>{cards[id].title}</b>
            </button>
            {page === 1 && modeOf(id) !== "voice" ? (
              <button
                className="item-action"
                aria-label={"更多操作 " + id}
                aria-expanded={actions === id}
                aria-controls={"actions-" + id}
                onClick={() => setActions(actions === id ? "" : id)}
                disabled={!ready}
              >
                <Ellipsis size={22} />
              </button>
            ) : (
              <button
                className="item-action"
                disabled={!ready}
                aria-label="收藏"
                aria-pressed={p.saved.includes(id)}
                onClick={() => save(id)}
              >
                <Bookmark
                  size={21}
                  fill={p.saved.includes(id) ? "#ffcc32" : "none"}
                />
              </button>
            )}
          </div>
          {actions === id && (
            <div
              id={"actions-" + id}
              className="item-extra-actions"
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setActions("");
                  document
                    .querySelector<HTMLButtonElement>(
                      '[aria-label="更多操作 ' + id + '"]',
                    )
                    ?.focus();
                }
              }}
            >
              <button
                aria-label={"口述练习 " + id}
                onClick={() => launch([id], cards[id].title, true, "interview")}
                disabled={!ready}
              >
                <Mic size={19} /> 口述练习
              </button>
              <button
                onClick={() => {
                  save(id);
                  setActions("");
                }}
                disabled={!ready}
              >
                <Bookmark
                  size={19}
                  fill={p.saved.includes(id) ? "#ffcc32" : "none"}
                />
                {p.saved.includes(id) ? "取消收藏" : "收藏"}
              </button>
            </div>
          )}
        </article>
      ))}
      {filtered.length > visible && (
        <button
          className="cta w-full mt-4"
          onClick={() => setVisible((n) => n + 50)}
        >
          加载更多题目
        </button>
      )}
    </>
  );
}
