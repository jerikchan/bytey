import { useEffect, useRef } from "react";
import { ArrowRight, Bookmark, Volume2, X } from "lucide-react";
import { play, type Game } from "../../lib/course";
import {
  language,
  answerMode,
  taskTypeLabels,
} from "../../../../../packages/contracts/question";
import type { Mode } from "../../../../../packages/contracts/speaking";
import { Region } from "../../components/region";
import { Block } from "../../components/home-skeleton";
import { bar } from "../../components/progress-bar";
import { useQuiz, type Mark } from "./use-quiz";
import { CodeBlock } from "./components/code-block";
import { ChoiceAnswer, WrittenAnswer } from "./components/question-answer";
import { AnswerReview } from "./components/answer-review";
import { AnswerFeedback } from "./components/answer-feedback";
import { Speaking } from "../speaking/speaking";
export default function Quiz({
  member,
  initial,
  game,
  exit,
  mark,
  practice,
  save,
  saved,
}: {
  member?: string;
  initial: Mode;
  game: Game;
  exit: () => void;
  mark: Mark;
  practice: (id: string, version: number, mode: Mode, ms: number) => void;
  save: (id: string) => void;
  saved: string[];
}) {
  const { entries } = game;
  const vm = useQuiz(game, entries, mark, practice);
  const {
    repeat,
    practiceOnly,
    queueRelated,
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
  if (!q) {
    const assessed = round.filter(
      (id) =>
        game.voiceMode !== "repeat" &&
        (!game.oral || answerMode(entries[id].q) === "voice"),
    ).length;
    return (
      <div className="finish">
        <img src="/panda.webp" alt="" />
        <h1>
          {!assessed || errors.length ? "本轮练习完成" : "本轮练习全部通过"}
        </h1>
        <p>
          {game.name} ·{" "}
          {assessed
            ? "本轮通过 " +
              (assessed - errors.length) +
              " / " +
              assessed +
              " 题"
            : "完成 " + round.length + " 次口语练习"}
        </p>

        {assessed > 0 && (
          <p className="accent">+{(assessed - errors.length) * 10} XP</p>
        )}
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
  }
  const reviewText = objective ? chosen.join("\n") : draft.trim();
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
        {id} · {repeat ? "跟读" : taskTypeLabels[type]}
        {!repeat && q.difficulty
          ? " · " + { easy: "简单", medium: "中等", hard: "困难" }[q.difficulty]
          : ""}
      </div>
      <h1
        ref={heading}
        lang={repeat ? "zh" : id.startsWith("E") && !q.taskType ? "zh" : "en"}
        tabIndex={-1}
      >
        {repeat
          ? "听完示范，再跟读"
          : id.startsWith("E") && !q.taskType
            ? q.title
            : q.en}
      </h1>
      {!repeat && (
        <>
          <div className="prompt-tools">
            <button
              className="link"
              disabled={speaking}
              onClick={() => play(q.en)}
            >
              <Volume2 size={18} /> 朗读题目
            </button>
            <button
              className="link"
              aria-expanded={cn}
              onClick={() => setCn(!cn)}
            >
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
        </>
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
          key={id}
          type={type}
          mode={mode}
          draft={draft}
          setDraft={setDraft}
          checked={seen}
          onBusy={setSpeaking}
        />
      )}
      {seen && !repeat && (
        <div className="fb" ref={fb}>
          <AnswerFeedback
            key={id}
            q={q}
            review={
              !oral && member ? (
                <AnswerReview
                  key={member + ":" + id + ":" + entry.version}
                  member={member}
                  qid={id}
                  version={entry.version}
                  question={q}
                  answer={reviewText}
                />
              ) : null
            }
            oral={oral}
            chosen={chosen}
            correct={correct}
            correctOptions={correctOptions}
            busy={speaking}
            entries={entries}
            round={round}
            archived={game.manifest.archived ?? []}
            queueRelated={game.oral ? undefined : queueRelated}
          />
        </div>
      )}
      {practiceOnly && (
        <p className="voice-note">口语练习单独记录，不影响闯关进度。</p>
      )}
      <footer className="quiz-actions">
        <div className="quiz-action-inner">
          {repeat || (practiceOnly && seen) ? (
            <button
              className="cta w-full"
              disabled={speaking}
              onClick={() => next(true)}
            >
              完成练习 <ArrowRight size={19} />
            </button>
          ) : !seen ? (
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
