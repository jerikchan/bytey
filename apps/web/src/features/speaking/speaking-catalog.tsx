import { Bookmark, Shuffle } from "lucide-react";
import type { StudyQuestionSummary } from "../../../../../packages/contracts/study-read";
import type { Study } from "../../../../../packages/contracts/study";
import type { Mode } from "../../../../../packages/contracts/speaking";
import {
  speakingCategorySchema,
  speakingCategoryLabels,
  type SpeakingCategory,
} from "../../../../../packages/contracts/speaking-question";
import {
  ListControls,
  SearchField,
  FilterField,
} from "../../components/list-controls";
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
  category,
  setCategory,
  topic,
  setTopic,
}: {
  category: SpeakingCategory | "";
  setCategory: (c: SpeakingCategory | "") => void;
  topic: string;
  setTopic: (t: string) => void;
  items: StudyQuestionSummary[];
  p: Study;
  ready: boolean;
  query: string;
  find: (s: string) => void;
  mode: Mode;
  choose: (m: Mode) => void;
  launch: (ids: string[], name: string, oral?: boolean, mode?: Mode) => void;
  save: (id: string) => void;
}) {
  const technicalTopics = [
    ...new Set(
      items
        .filter((q) => categoryOf(q) === "technical")
        .flatMap((q) => q.topics ?? [])
        .filter((t) => t !== "English interview"),
    ),
  ].sort();
  const term = query.trim().toLowerCase();
  const filtered = items.filter(
    (q) =>
      (!category || categoryOf(q) === category) &&
      (!topic || q.topics?.includes(topic)) &&
      (mode !== "repeat" || !!q.speakingRepeat) &&
      [
        q.id,
        q.title,
        mode === "repeat" ? q.speakingRepeat : q.en,
        q.zh,
        ...(q.topics ?? []),
      ]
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
      <ListControls
        search={
          <SearchField value={query} onChange={find} label="搜索口语题" />
        }
        active={topic ? 1 : 0}
        reset={() => setTopic("")}
        filter={
          category === "technical" ? (
            <FilterField label="技术知识点">
              <select
                aria-label="技术知识点"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
              >
                <option value="">全部</option>
                {technicalTopics.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </FilterField>
          ) : undefined
        }
      >
        <div className="catalog-select">
          <select
            aria-label="口语分类"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value as SpeakingCategory | "");
              setTopic("");
            }}
          >
            <option value="">全部分类</option>
            {speakingCategorySchema.options.map((c) => (
              <option value={c} key={c}>
                {speakingCategoryLabels[c]}
              </option>
            ))}
          </select>
        </div>
      </ListControls>
      <div className="list-result-row">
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
                mode,
              )
            }
          >
            <Shuffle size={17} /> 随机练 {Math.min(5, ordered.length)} 题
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
              setTopic("");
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
            onClick={() =>
              launch([q.id], mode === "repeat" ? "跟读" : q.title, true, mode)
            }
          >
            <small>
              {q.id}
              {!category ? " · " + speakingCategoryLabels[categoryOf(q)] : ""}
              {mode === "interview" && q.speakingSeconds
                ? " · " + q.speakingSeconds + " 秒"
                : ""}
              {mode === "interview"
                ? p.done.includes(q.id)
                  ? " · ✓ 已掌握"
                  : ""
                : p.voicePractice?.[q.id]?.repeat
                  ? " · 已跟读 " + p.voicePractice[q.id].repeat + " 次"
                  : ""}
            </small>
            <b>{q.title}</b>
            {mode === "repeat" && (
              <span className="speaking-preview" lang="en">
                {q.speakingRepeat}
              </span>
            )}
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
