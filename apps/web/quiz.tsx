import { lazy, useState, useRef, useEffect } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  CircleX,
  Volume2,
  X,
} from "lucide-react";
import { play, shuffled, sources, type Game } from "./course";
import { questionOptions } from "../../packages/query/client";
import type { Mode } from "../../packages/contracts/speaking";
import { Region } from "./region";
import { Block } from "./home-skeleton";
const Speaking = lazy(() =>
  import("./speaking").then((m) => ({ default: m.Speaking })),
);
const panda = "/panda.webp";
function bar(v: number, m: number) {
  return (
    <div className="track">
      <div style={{ width: Math.min((v / m) * 100, 100) + "%" }} />
    </div>
  );
}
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
  mark: (
    i: string,
    ok: boolean,
    oral: boolean,
    choice: number,
    ms: number,
    version: number,
  ) => void;
  save: (i: string) => void;
  saved: string[];
}) {
  const { data: entries } = useSuspenseQuery(
    questionOptions(game.revision, game.loadIds),
  );
  const cards = Object.fromEntries(
    Object.entries(entries).map(([id, entry]) => [id, entry.q]),
  );
  const [speaking, setSpeaking] = useState(false);
  const [at, setAt] = useState(0),
    [choice, choose] = useState(""),
    [seen, reveal] = useState(false),
    [cn, setCn] = useState(false),
    [errors, miss] = useState<string[]>([]),
    [round, setRound] = useState(game.ids);
  const [opts, setOpts] = useState(() =>
    shuffled(cards[game.ids[0]].options || []),
  );
  const began = useRef(Date.now());
  const elapsed = () =>
    Math.max(0, Math.min(86400000, Date.now() - began.current));
  const fb = useRef<HTMLDivElement>(null);
  useEffect(() => () => window.speechSynthesis?.cancel(), []);
  const id = round[at],
    q = cards[id],
    oral = game.oral || !q?.options;
  function next(ok: boolean) {
    window.speechSynthesis?.cancel();
    if (oral) mark(id, ok, true, -1, elapsed(), entries[id].version);
    began.current = Date.now();
    if (!ok) miss((prev) => [...prev, id]);
    setAt(at + 1);
    reveal(false);
    setCn(false);
    choose("");
    setOpts(shuffled(cards[round[at + 1]]?.options || []));
    window.scrollTo(0, 0);
  }
  function show() {
    if (!oral)
      mark(
        id,
        correct,
        false,
        q.options!.indexOf(choice),
        elapsed(),
        entries[id].version,
      );
    reveal(true);
    setTimeout(
      () => fb.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
      40,
    );
  }
  const correct = q?.options?.[0] === choice;
  if (!q)
    return (
      <div className="finish">
        <img src={panda} alt="" />
        <h1>{errors.length ? "本轮练习完成" : "全部掌握！"}</h1>
        <p>
          {game.name} · 掌握 {round.length - errors.length} / {round.length} 题
        </p>
        <p className="motto">A little smarter, byte by byte.</p>
        <p className="accent">+{(round.length - errors.length) * 10} XP</p>
        {errors.length > 0 && (
          <button
            className="cta"
            onClick={() => {
              began.current = Date.now();
              setRound(errors);
              miss([]);
              setAt(0);
              setOpts(shuffled(cards[errors[0]].options || []));
            }}
          >
            再练 {errors.length} 道错题
          </button>
        )}
        <button className={errors.length ? "link" : "cta"} onClick={exit}>
          完成并返回
        </button>
      </div>
    );
  return (
    <main className="quiz">
      <header className="row gap-5">
        <button aria-label="退出练习" onClick={exit}>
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
      <div className="kicker">
        {game.name}　·　{id}　·　{oral ? "英语口语" : "单选题"}
      </div>
      <h1>{id.startsWith("E") ? q.title : q.en}</h1>
      <div className="flex flex-wrap gap-5 my-4">
        {!id.startsWith("E") && (
          <>
            <button
              className="link"
              disabled={speaking}
              onClick={() => play(q.en)}
            >
              <Volume2 size={18} /> 朗读题目
            </button>
            <button className="link" onClick={() => setCn(!cn)}>
              {cn ? "隐藏中文" : "查看中文"}
            </button>
          </>
        )}
      </div>
      {(cn || id.startsWith("E")) && <p className="mb-4">{q.zh}</p>}
      {q.code && <pre>{q.code}</pre>}
      {!oral ? (
        <div className="grid gap-3 my-5">
          {opts.map((o, j) => (
            <button
              disabled={seen}
              key={o}
              className={
                "option " +
                (seen && o === q.options![0]
                  ? "yes"
                  : o === choice
                    ? seen
                      ? "no"
                      : "picked"
                    : "")
              }
              onClick={() => choose(o)}
            >
              <b>{"ABCD"[j]}</b>
              {o}
            </button>
          ))}
        </div>
      ) : (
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
            version={entries[id].version}
            listen={play}
            onBusy={setSpeaking}
          />
        </Region>
      )}
      {!seen ? (
        <button
          className="cta w-full"
          disabled={speaking || (!oral && !choice)}
          onClick={show}
        >
          {oral ? "查看参考答案" : "检查答案"}
        </button>
      ) : (
        <div className="fb" ref={fb}>
          <div
            className={"verdict " + (!oral && !correct ? "bad" : "")}
            role="status"
          >
            {oral ? <BookOpen /> : correct ? <CheckCircle2 /> : <CircleX />}
            {oral
              ? "参考答案"
              : correct
                ? "答对了！ +10 XP"
                : "正确答案为 " + q.options![0]}
          </div>
          <p>{q.answer}</p>
          <div className="spoken">
            <button
              className="link"
              disabled={speaking}
              onClick={() => play(q.say)}
            >
              <Volume2 size={19} /> 英文参考回答
            </button>
            <p>{q.say}</p>
          </div>
          {q.trap && (
            <p>
              <b>常见陷阱　</b>
              {q.trap}
            </p>
          )}
          {q.follow && (
            <p>
              <b>追问　</b>
              {q.follow}
            </p>
          )}
          {q.extra && (
            <details>
              <summary>变体与补充</summary>
              <p>{q.extra}</p>
            </details>
          )}
          {q.solutions.map((s, i) => (
            <details key={i}>
              <summary>参考代码 {i + 1}</summary>
              <pre>{s}</pre>
            </details>
          ))}
          <details>
            <summary>
              {sources[q.kind]}
              {!oral ? " · 选项为自编" : ""}
            </summary>
            {q.refs.length
              ? q.refs.map((r, i) => (
                  <a
                    className="link"
                    href={r}
                    target="_blank"
                    rel="noreferrer"
                    key={r}
                  >
                    {i + 1}. {new URL(r).hostname}
                  </a>
                ))
              : "自主整理的口语练习"}
          </details>
          <div className="actions">
            {oral ? (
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
            ) : (
              <button className="cta" onClick={() => next(correct)}>
                继续 <ArrowRight size={19} />
              </button>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
