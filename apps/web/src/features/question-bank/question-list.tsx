import { useState, useEffect } from "react";
import { Search, Shuffle, ArrowRight, Bookmark, Mic } from "lucide-react";
import type {
  StudyManifest,
  StudyIndex,
} from "../../../../../packages/contracts/study-read";
import type { Mode } from "../../../../../packages/contracts/speaking";
import type { Study } from "../../../../../packages/contracts/study";
import { shuffled } from "../../lib/course";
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
  const [typeFilter, setTypeFilter] = useState<TaskType | "">(""),
    [modeFilter, setModeFilter] = useState<AnswerMode | "">(""),
    [topic, setTopic] = useState(""),
    [difficulty, setDifficulty] = useState("");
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
  useEffect(
    () => setVisible(50),
    [page, query, filter, typeFilter, modeFilter, topic, difficulty],
  );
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
      <p className="sub">
        {page === 1
          ? "按题号或知识点查找，随时跳转练习。"
          : page === 2
            ? "答对后，这道题会自动移出错题本。"
            : "选一道题录音，回听自己的回答，或提交给 AI 教练。"}
      </p>

      {page === 1 && (
        <button className="karat-entry" onClick={() => goto(1, "Karat 专项")}>
          <div>
            <b>Karat 专项训练</b>
            <span>重点 20 · 原生前端 · 模拟面试</span>
          </div>
          <ArrowRight size={20} />
        </button>
      )}
      <label className="search">
        <Search />
        <input
          value={query}
          placeholder="搜索题号、关键词…"
          onChange={(e) => find(e.target.value)}
        />
      </label>
      {page === 1 && (
        <div className="filters">
          {["全部", "重点 20", "收藏", "P0", "已掌握"].map((f) => (
            <button
              key={f}
              className={filter === f ? "on" : ""}
              onClick={() => select(f)}
            >
              {f}
            </button>
          ))}
          <select
            aria-label="筛选单元"
            value={units.some((u) => u.name === filter) ? filter : ""}
            onChange={(e) => select(e.target.value || "全部")}
          >
            <option value="">按单元</option>
            {units.map((u) => (
              <option key={u.name}>{u.name}</option>
            ))}
          </select>
        </div>
      )}
      {page === 1 && (
        <div className="question-type-filter">
          <select
            aria-label="考察方式"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as TaskType | "")}
          >
            <option value="">全部考察方式</option>
            {taskTypeSchema.options.map((t) => (
              <option key={t} value={t}>
                {taskTypeLabels[t]}
              </option>
            ))}
          </select>
          <select
            aria-label="作答方式"
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value as AnswerMode | "")}
          >
            <option value="">全部作答方式</option>
            {answerModeSchema.options.map((m) => (
              <option key={m} value={m}>
                {answerModeLabels[m]}
              </option>
            ))}
          </select>
          <select
            aria-label="知识点"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
          >
            <option value="">全部知识点</option>
            {topics.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <select
            aria-label="难度"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
          >
            <option value="">全部难度</option>
            <option value="easy">简单</option>
            <option value="medium">中等</option>
            <option value="hard">困难</option>
            <option value="unrated">未标注</option>
          </select>
        </div>
      )}
      <div className="row my-5">
        <b>共 {filtered.length} 题</b>
        {filtered.length > 0 && (
          <button
            className="link"
            disabled={!ready}
            onClick={() => launch(shuffled(filtered).slice(0, 5), nav[page])}
          >
            <Shuffle size={18} /> 随机练习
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
          <button className="link" onClick={() => goto(0)}>
            去学习 <ArrowRight />
          </button>
        </div>
      )}
      {filtered.slice(0, visible).map((id) => (
        <div key={id} className="item">
          <button
            disabled={!ready}
            onClick={() => launch([id], cards[id].title)}
          >
            <small>
              {id} · {cards[id].p} · {taskTypeLabels[typeOf(id)]} ·{" "}
              {answerModeLabels[modeOf(id)]}{" "}
              {p.done.includes(id) ? " · ✓ 已掌握" : ""}
            </small>
            <b>{cards[id].title}</b>
          </button>
          {page === 1 && modeOf(id) !== "voice" && (
            <button
              title="口述练习"
              aria-label={"口述练习 " + id}
              disabled={!ready}
              onClick={() => {
                launch([id], cards[id].title, true, "interview");
              }}
            >
              <Mic size={19} />
            </button>
          )}
          <button disabled={!ready} aria-label="收藏" onClick={() => save(id)}>
            <Bookmark
              size={21}
              fill={p.saved.includes(id) ? "#ffcc32" : "none"}
            />
          </button>
        </div>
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
