import { lazy, useEffect, useRef } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, Bookmark, Volume2, X } from "lucide-react";
import { play, type Game } from "../../lib/course";
import { questionOptions } from "../../../../../packages/query/client";
import {
  language,
  taskTypeLabels,
  answerModeLabels,
} from "../../../../../packages/contracts/question";
import type { Mode } from "../../../../../packages/contracts/speaking";
import { Region } from "../../components/region";
import { Block } from "../../components/home-skeleton";
import { bar } from "../../components/progress-bar";
import { useQuiz, type Mark } from "./use-quiz";
import { CodeBlock } from "./components/code-block";
import { ChoiceAnswer, WrittenAnswer } from "./components/question-answer";
import { AnswerFeedback } from "./components/answer-feedback";
const Speaking = lazy(() =>
  import("../speaking/speaking").then((m) => ({ default: m.Speaking })),
);
export default function Quiz({
  member,
  initial,
  game,
  exit,
  mark,
  save,
  saved,
}: {
  member?: string;
  initial: Mode;
  game: Game;
  exit: () => void;
  mark: Mark;
  save: (id: string) => void;
  saved: string[];
}) {
  const { data: entries } = useSuspenseQuery(
    questionOptions(game.revision, game.loadIds),
  );
  const vm = useQuiz(game, entries, mark);
  const {
    at,
    round,
    id,
    q,
    entry,
    type,
    oral,
    objective,
    seen,
    chosen,
    multiple,
    mode,
    correctOptions,
    choose,
    opts,
    correct,
    cn,
    setCn,
    draft,
    setDraft,
    speaking,
    setSpeaking,
    fb,
    show,
    next,
    errors,
    retry,
  } = vm;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), [id]);
  if (!q)
    return (
      <div className="finish">
        <img src="/panda.webp" alt="" />
        <h1>{errors.length ? "本轮练习完成" : "本轮练习全部通过"}</h1>
        <p>
          {game.name} · 本轮通过 {round.length - errors.length} / {round.length}{" "}
          题
        </p>

        <p className="accent">+{(round.length - errors.length) * 10} XP</p>
        {errors.length > 0 && (
          <button className="cta" onClick={retry}>
            再练 {errors.length} 道错题
          </button>
        )}
        <button className={errors.length ? "link" : "cta"} onClick={exit}>
          完成并返回
        </button>
      </div>
    );
  return (
    <main className="quiz quiz-v31">
      <header className="row gap-5">
        <button
          aria-label="退出练习"
          onClick={() => {
            if (
              !seen &&
              draft.trim() &&
              !confirm("尚有未提交的作答，退出本次练习？")
            )
              return;
            exit();
          }}
        >
          <X />
        </button>
        {bar(at, round.length)}
        <b>
          {at + 1} / {round.length}
        </b>
        <button
          aria-label="收藏题目"
          aria-pressed={saved.includes(id)}
          onClick={() => save(id)}
        >
          <Bookmark fill={saved.includes(id) ? "#ffd044" : "none"} />
        </button>
      </header>
      <div className="question-meta">
        <span>
          {game.name} · {id}
        </span>
        <span className="type-chip">{taskTypeLabels[type]}</span>
        <span className="type-chip">
          {answerModeLabels[oral ? "voice" : mode]}
        </span>
        {q.difficulty && (
          <span className="type-chip">
            {{ easy: "简单", medium: "中等", hard: "困难" }[q.difficulty]}
          </span>
        )}
      </div>
      <h1
        ref={heading}
        lang={id.startsWith("E") && !q.taskType ? "zh" : "en"}
        tabIndex={-1}
      >
        {id.startsWith("E") && !q.taskType ? q.title : q.en}
      </h1>
      <div className="prompt-tools">
        <button className="link" disabled={speaking} onClick={() => play(q.en)}>
          <Volume2 size={18} /> 朗读题目
        </button>
        <button className="link" aria-expanded={cn} onClick={() => setCn(!cn)}>
          {cn ? "隐藏中文" : "查看中文"}
        </button>
      </div>
      {(cn || (id.startsWith("E") && !q.taskType)) && (
        <p className="question-translation">{q.zh}</p>
      )}
      {q.code && (
        <CodeBlock
          key={id}
          code={q.code}
          lang={q.codeLanguage ?? language(q.code)}
        />
      )}
      {objective ? (
        <ChoiceAnswer
          options={opts}
          chosen={chosen}
          multiple={multiple}
          checked={seen}
          correct={correctOptions}
          choose={choose}
        />
      ) : oral ? (
        <Region
          fallback={
            <div className="voice-panel sk-stack" aria-busy="true">
              <Block width="100%" height={44} />
              <Block width="100%" height={90} />
            </div>
          }
        >
          <Speaking
            key={id + "-" + at}
            initial={initial}
            member={member}
            qid={id}
            q={q}
            version={entry.version}
            voiceVersions={entry.voiceVersions}
            listen={play}
            onBusy={setSpeaking}
          />
        </Region>
      ) : (
        <WrittenAnswer
          type={type}
          mode={mode}
          draft={draft}
          setDraft={setDraft}
          checked={seen}
        />
      )}
      {seen && (
        <div className="fb" ref={fb}>
          <AnswerFeedback
            key={id}
            q={q}
            oral={oral}
            chosen={chosen}
            correct={correct}
            correctOptions={correctOptions}
            busy={speaking}
          />
        </div>
      )}
      <footer className="quiz-actions">
        <div className="quiz-action-inner">
          {!seen ? (
            <button
              className="cta w-full"
              disabled={speaking || (objective && !chosen.length)}
              onClick={show}
            >
              {objective ? "检查答案" : "查看参考答案"}
            </button>
          ) : objective ? (
            <button className="cta w-full" onClick={() => next(correct)}>
              继续 <ArrowRight size={19} />
            </button>
          ) : (
            <>
              <button
                className="cta secondary"
                disabled={speaking}
                onClick={() => next(false)}
              >
                需要复习
              </button>
              <button
                className="cta"
                disabled={speaking}
                onClick={() => next(true)}
              >
                已掌握 +10 XP
              </button>
            </>
          )}
        </div>
      </footer>
    </main>
  );
}
