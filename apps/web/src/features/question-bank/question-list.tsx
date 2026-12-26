import { useState, useEffect } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Search, Shuffle, ArrowRight, Bookmark } from "lucide-react";
import { studyIndexOptions } from "../../../../../packages/query/client";
import type { StudyManifest } from "../../../../../packages/contracts/study-read";
import type { Mode } from "../../../../../packages/contracts/speaking";
import type { Study } from "../../../../../packages/contracts/study";
import { shuffled } from "../../lib/course";
import { ListSkeleton } from "../../components/home-skeleton";
import { VoiceTabs } from "../speaking/voice-tabs";
const nav = ["学习路径", "全部题库", "错题复习", "英语口语", "学习成就"];
const panda = "/panda.webp";
type Props = {
  manifest: StudyManifest;
  page: number;
  p: Study;
  ready: boolean;
  progressError: boolean;
  retryProgress: () => void;
  query: string;
  find: (s: string) => void;
  filter: string;
  select: (s: string) => void;
  voiceMode: Mode;
  setVoiceMode: (mode: Mode) => void;
  goto: (page: number) => void;
  launch: (ids: string[], name: string, oral?: boolean) => void;
  save: (id: string) => void;
};
export default function QuestionList({
  manifest,
  page,
  p,
  ready,
  progressError,
  retryProgress,
  query,
  find,
  filter,
  select,
  voiceMode,
  setVoiceMode,
  goto,
  launch,
  save,
}: Props) {
  const { data } = useSuspenseQuery(studyIndexOptions(manifest.revision));
  const cards = Object.fromEntries(data.items.map((q) => [q.id, q]));
  const { units, priority, phrases } = manifest;
  const all = units.flatMap((u) => u.lessons.flatMap((l) => l.ids));
  const [visible, setVisible] = useState(50);
  useEffect(() => setVisible(50), [page, query, filter]);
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
      : page === 3
        ? [...phrases, ...all.filter((i) => !phrases.includes(i))]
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
        [i, cards[i].title, cards[i].en, cards[i].zh]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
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
      {page === 3 && <VoiceTabs mode={voiceMode} choose={setVoiceMode} />}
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
          {["全部", "重点 20", "单选", "收藏", "P0", "已掌握"].map((f) => (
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
      <div className="row my-5">
        <b>共 {matches.length} 题</b>
        {matches.length > 0 && (
          <button
            className="link"
            disabled={!ready}
            onClick={() =>
              launch(shuffled(matches).slice(0, 5), nav[page], page === 3)
            }
          >
            <Shuffle size={18} /> 随机练习
          </button>
        )}
      </div>
      {matches.length === 0 && (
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
      {matches.slice(0, visible).map((id) => (
        <div key={id} className="item">
          <button
            disabled={!ready}
            onClick={() => launch([id], cards[id].title, page === 3)}
          >
            <small>
              {id} · {cards[id].p} ·{" "}
              {page === 3 || !cards[id].single ? "口述" : "单选"}{" "}
              {p.done.includes(id) ? " · ✓ 已掌握" : ""}
            </small>
            <b>{cards[id].title}</b>
          </button>
          <button disabled={!ready} aria-label="收藏" onClick={() => save(id)}>
            <Bookmark
              size={21}
              fill={p.saved.includes(id) ? "#ffcc32" : "none"}
            />
          </button>
        </div>
      ))}
      {matches.length > visible && (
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
