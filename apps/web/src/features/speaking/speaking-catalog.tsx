import { useState } from "react";
import { Bookmark, Search, Shuffle } from "lucide-react";
import type { StudyQuestionSummary } from "../../../../../packages/contracts/study-read";
import type { Study } from "../../../../../packages/contracts/study";
import type { Mode } from "../../../../../packages/contracts/speaking";
import {
  speakingCategorySchema,
  speakingCategoryLabels,
  type SpeakingCategory,
} from "../../../../../packages/contracts/speaking-question";
import { shuffled } from "../../lib/course";
import { VoiceTabs } from "./voice-tabs";
export function categoryOf(q: StudyQuestionSummary): SpeakingCategory {
  return (
    q.speakingCategory ??
    (/^Q13(?:-|$)/.test(q.id)
      ? "experience"
      : q.taskType === "debug" || q.taskType === "system-design"
        ? "scenario"
        : /^E(?:01|05|06|12|13)$/.test(q.id)
          ? "communication"
          : "technical")
  );
}
export function SpeakingCatalog({
  items,
  p,
  ready,
  query,
  find,
  mode,
  choose,
  launch,
  save,
}: {
  items: StudyQuestionSummary[];
  p: Study;
  ready: boolean;
  query: string;
  find: (s: string) => void;
  mode: Mode;
  choose: (m: Mode) => void;
  launch: (ids: string[], name: string, oral?: boolean) => void;
  save: (id: string) => void;
}) {
  const [category, setCategory] = useState<SpeakingCategory | "">("");
  const term = query.trim().toLowerCase();
  const filtered = items.filter(
    (q) =>
      (!category || categoryOf(q) === category) &&
      [q.id, q.title, q.en, q.zh, ...(q.topics ?? [])]
        .join(" ")
        .toLowerCase()
        .includes(term),
  );
  const ordered = [...filtered].sort(
    (a, b) =>
      Number(b.id.toLowerCase() === term) - Number(a.id.toLowerCase() === term),
  );
  return (
    <section className="speaking-catalog" aria-labelledby="speaking-title">
      <h1 id="speaking-title">英语口语</h1>
      <VoiceTabs mode={mode} choose={choose} />
      <p className="sub">
        {mode === "interview"
          ? "按面试场景训练真实英文表达；录音后可对照要点或提交评测。"
          : "练习短句的听辨与复述，转写匹配度不代表发音评分。"}
      </p>
      <div className="speaking-categories" role="group" aria-label="口语分类">
        <button aria-pressed={category === ""} onClick={() => setCategory("")}>
          全部 <span>{items.length}</span>
        </button>
        {speakingCategorySchema.options.map((c) => (
          <button
            key={c}
            aria-pressed={category === c}
            onClick={() => setCategory(c)}
          >
            {speakingCategoryLabels[c]}{" "}
            <span>{items.filter((q) => categoryOf(q) === c).length}</span>
          </button>
        ))}
      </div>
      <label className="search">
        <Search />
        <input
          value={query}
          placeholder="搜索题号、关键词…"
          onChange={(e) => find(e.target.value)}
          aria-label="搜索口语题"
        />
      </label>
      <div className="row my-5">
        <b>共 {ordered.length} 题</b>
        {!!ordered.length && (
          <button
            className="link"
            disabled={!ready}
            onClick={() =>
              launch(
                shuffled(ordered)
                  .slice(0, 5)
                  .map((q) => q.id),
                category ? speakingCategoryLabels[category] : "英语口语",
                true,
              )
            }
          >
            <Shuffle size={18} /> 随机练习
          </button>
        )}
      </div>
      {!ordered.length && (
        <div className="empty">
          <h2>没有匹配的口语题</h2>
          <button
            className="link"
            onClick={() => {
              find("");
              setCategory("");
            }}
          >
            清除筛选
          </button>
        </div>
      )}
      {ordered.map((q) => (
        <article className="item speaking-item" key={q.id}>
          <button
            disabled={!ready}
            onClick={() => launch([q.id], q.title, true)}
          >
            <small>
              {q.id} · {speakingCategoryLabels[categoryOf(q)]}
              {mode === "interview" && q.speakingSeconds
                ? " · " + q.speakingSeconds + " 秒"
                : mode === "repeat"
                  ? " · 短句"
                  : ""}
              {p.done.includes(q.id) ? " · ✓ 已掌握" : ""}
            </small>
            <b>{q.title}</b>
            {mode === "interview" && (
              <span className="speaking-preview" lang="en">
                {q.en}
              </span>
            )}
          </button>
          <button
            aria-label="收藏"
            aria-pressed={p.saved.includes(q.id)}
            disabled={!ready}
            onClick={() => save(q.id)}
          >
            <Bookmark
              size={20}
              fill={p.saved.includes(q.id) ? "#ffcc32" : "none"}
            />
          </button>
        </article>
      ))}
    </section>
  );
}
