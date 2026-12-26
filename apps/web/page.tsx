import { useSearch, useNavigate } from "@tanstack/react-router";
import { Speaking, VoiceTabs } from "./speaking";
import type { Mode } from "../../packages/contracts/speaking";
import { Account, Insights, useStudy } from "./cloud";
import { versions } from "./course";
import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Star,
  CodeXml,
  Cloud,
  Trophy,
  House,
  Layers,
  Flame,
  Zap,
  Mic,
  Bookmark,
  Settings,
  RotateCcw,
  X,
  Volume2,
  Search,
  LockKeyhole,
  Dumbbell,
  Target,
  ArrowRight,
  CheckCircle2,
  CircleX,
  Headphones,
  Gift,
  Shuffle,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import {
  all,
  cards,
  units,
  priority,
  phrases,
  streak,
  date,
  sources,
} from "./course";
const nav = ["学习路径", "全部题库", "错题复习", "英语口语", "学习成就"];
const icons = [House, Layers, RotateCcw, Mic, Trophy];
const nodeIcons = [Star, BookOpen, CodeXml, Dumbbell, Trophy];

const panda = "/panda.webp";
function play(s: string, rate = 0.91) {
  if (!window.speechSynthesis) {
    alert("当前浏览器不支持朗读，请在系统浏览器打开。");
    return;
  }
  speechSynthesis.cancel();
  const a = new SpeechSynthesisUtterance(s);
  a.lang = "en-US";
  a.rate = rate;
  a.onerror = (e) => {
    if (!["canceled", "interrupted"].includes(e.error))
      alert("当前设备无法朗读，请检查英文语音包。");
  };
  speechSynthesis.speak(a);
}
function bar(v: number, m: number) {
  return (
    <div className="track">
      <div style={{ width: Math.min((v / m) * 100, 100) + "%" }} />
    </div>
  );
}
function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section className="p-6">
        <div className="row mb-5">
          <h2>{title}</h2>
          <button aria-label="关闭" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </section>
    </dialog>
  );
}
function shuffled(a: string[]) {
  let b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}
type Game = { ids: string[]; name: string; oral: boolean };
function Quiz({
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
  ) => void;
  save: (i: string) => void;
  saved: string[];
}) {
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
    if (oral) mark(id, ok, true, -1, elapsed());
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
    if (!oral) mark(id, correct, false, q.options!.indexOf(choice), elapsed());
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
        <Speaking
          key={id + "-" + at}
          initial={initial}
          member={member}
          qid={id}
          listen={play}
          onBusy={setSpeaking}
        />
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
type InstallEvent = Event & { prompt: () => Promise<void> };
export default function Home() {
  const [install, setInstall] = useState<InstallEvent | null>(null);
  const [standalone, setStandalone] = useState(false);
  const [offline, setOffline] = useState("");
  useEffect(() => {
    if (location.protocol === "file:" || !import.meta.env.PROD) return;
    setStandalone(
      window.matchMedia("(display-mode: standalone)").matches ||
        !!(navigator as Navigator & { standalone?: boolean }).standalone,
    );
    const prompt = (e: Event) => {
      e.preventDefault();
      setInstall(e as InstallEvent);
    };
    const installed = () => {
      setInstall(null);
      setStandalone(true);
    };
    window.addEventListener("beforeinstallprompt", prompt);
    window.addEventListener("appinstalled", installed);
    if ("serviceWorker" in navigator) {
      setOffline("正在缓存应用资源…");
      navigator.serviceWorker
        .register("/sw.js", { updateViaCache: "none" })
        .then((reg) => {
          if (reg.installing)
            reg.installing.addEventListener("statechange", (e) => {
              if (
                (e.target as ServiceWorker).state === "redundant" &&
                !reg.active
              )
                setOffline("离线缓存未完成，联网后请刷新。");
            });
          return navigator.serviceWorker.ready;
        })
        .then(() => setOffline("应用资源已缓存，练习和同步需要联网。"))
        .catch(() => setOffline("离线缓存不可用，请联网使用。"));
    } else setOffline("当前浏览器不支持离线缓存。");
    return () => {
      window.removeEventListener("beforeinstallprompt", prompt);
      window.removeEventListener("appinstalled", installed);
    };
  }, []);

  const [voiceMode, setVoiceMode] = useState<Mode>("interview");
  const { tab: page } = useSearch({ strict: false }) as { tab: number };
  const navigate = useNavigate();
  const [modal, pop] = useState(""),
    [game, setGame] = useState<Game | null>(null),
    [query, find] = useState(""),
    [filter, select] = useState("全部"),
    [shift, rotate] = useState(0);
  const [today, day] = useState("");
  const cloud = useStudy(!!game);
  const { p, record, warn, ready } = cloud;
  function closeSettings() {
    cloud.dismiss();
    pop("");
  }
  useEffect(() => {
    if (ready && cloud.notice) pop("学习设置");
  }, [ready, cloud.notice]);
  useEffect(() => {
    day(date());
    const t = setInterval(() => day(date()), 30000);
    return () => clearInterval(t);
  }, []);
  const unit = units[p.unit],
    d = p.days[today] || { xp: 0, n: 0, voice: 0 },
    xp = Object.values(p.days).reduce((s, x) => s + x.xp, 0);
  const cleared = (ids: string[]) => ids.every((i) => p.done.includes(i));
  const first = unit.lessons.findIndex((l) => !cleared(l.ids));
  const progress = unit.lessons.filter((l) => cleared(l.ids)).length;
  const phrase = cards[phrases[shift % phrases.length]];
  function goto(i: number, f = "全部") {
    void navigate({ to: "/", search: { tab: i } });
    find("");
    select(f);
    pop("");
    window.scrollTo(0, 0);
  }
  function launch(ids: string[], name: string, oral = false) {
    if (!ready) return;
    if (!ids.length) return;
    window.speechSynthesis?.cancel();
    setGame({ ids, name, oral });
    pop("");
    window.scrollTo(0, 0);
  }
  function begin(n: number) {
    const l = unit.lessons[n];
    const left = l.ids.filter((i) => !p.done.includes(i));
    launch(left.length ? left : l.ids, l.title);
  }
  function mark(
    id: string,
    ok: boolean,
    oral: boolean,
    choice: number,
    ms: number,
  ) {
    day(date());
    record({
      kind: "answer",
      id,
      ok,
      oral,
      choice,
      ms,
      version: versions[id] || 1,
    });
  }
  function save(id: string) {
    record({ kind: "save", id, on: !p.saved.includes(id) });
  }
  function change(i: number) {
    record({ kind: "unit", value: i });
    goto(0);
  }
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
          (filter === "单选" && cards[i].options) ||
          (filter === "P0" && cards[i].p === "P0") ||
          units
            .find((u) => u.name === filter)
            ?.lessons.some((l) => l.ids.includes(i))) &&
        [i, cards[i].title, cards[i].en, cards[i].zh]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    );
  const stats = (
    <div className="stats">
      <button onClick={() => goto(4)} aria-label="连续学习">
        <Flame fill="#ff922a" color="#ff781f" />
        {ready ? streak(p) : 0} 天
      </button>
      <button onClick={() => goto(4)} aria-label="总经验">
        <Zap fill="#ffce28" color="#ffb013" />
        {xp} XP
      </button>
      <button onClick={() => goto(1, "收藏")} aria-label="我的收藏">
        <Bookmark fill="#ff657c" color="#fa5072" />
        {p.saved.length}
      </button>
    </div>
  );
  if (game)
    return (
      <Quiz
        member={cloud.user?.id}
        initial={voiceMode}
        game={game}
        mark={mark}
        exit={() => {
          setGame(null);
          window.scrollTo(0, 0);
        }}
        save={save}
        saved={p.saved}
      />
    );
  const quests = [
    { icon: Zap, label: "获得 " + p.goal + " XP", v: d.xp, m: p.goal },
    { icon: Target, label: "完成 5 道练习", v: d.n, m: 5 },
    { icon: Mic, label: "练习 2 次英文口述", v: d.voice, m: 2 },
  ];
  const widgets = (
    <>
      <section className="panel">
        <div className="row">
          <h2>每日任务</h2>
          <button className="link" onClick={() => pop("学习设置")}>
            调整目标
          </button>
        </div>
        {quests.map(({ icon: I, label, v, m }, i) => (
          <button
            className={"quest q" + i}
            key={i}
            onClick={() => (i === 2 ? goto(3) : begin(Math.max(0, first)))}
          >
            <I size={32} strokeWidth={2.6} />
            <div className="grow">
              <div className="row">
                <b>{label}</b>
                <small>{v >= m ? "✓" : v + " / " + m}</small>
              </div>
              {bar(v, m)}
            </div>
          </button>
        ))}
      </section>
      <section className="panel week">
        <div className="row">
          <h2>本周打卡</h2>
          <Flame color="#ff821e" fill="#ffad36" />
        </div>
        <div className="row">
          {"一二三四五六日".split("").map((a, i) => {
            let n = ready ? i - ((new Date().getDay() + 6) % 7) : 9;
            return (
              <div className={n === 0 ? "today" : ""} key={i}>
                {a}
                <span className={ready && p.days[date(n)] ? "checked" : ""}>
                  {ready && p.days[date(n)] ? (
                    <Check size={16} strokeWidth={4} />
                  ) : null}
                </span>
              </div>
            );
          })}
        </div>
      </section>
      <section className="panel phrase">
        <div className="row">
          <h2>
            <Headphones size={21} /> 面试英语
          </h2>
          <button
            aria-label="换一句"
            onClick={() => {
              window.speechSynthesis?.cancel();
              rotate(shift + 1);
            }}
          >
            <RefreshCw size={18} />
          </button>
        </div>
        <p>{phrase.say}</p>
        <div className="row">
          <span>{phrase.title}</span>
          <button aria-label="朗读例句" onClick={() => play(phrase.say)}>
            <Volume2 size={22} />
          </button>
        </div>
      </section>
    </>
  );
  return (
    <div className="shell">
      <aside>
        <button
          className="brand"
          aria-label="Bytey 小字节 · 首页"
          onClick={() => goto(0)}
        >
          <span>
            <CodeXml size={29} strokeWidth={3.2} />
          </span>
          Bytey <small>小字节</small>
        </button>
        <nav aria-label="主导航">
          {nav.map((v, i) => {
            const I = icons[i];
            return (
              <button
                key={i}
                aria-label={v}
                aria-current={page === i ? "page" : undefined}
                className={page === i ? "active" : ""}
                onClick={() => goto(i)}
              >
                <I size={26} strokeWidth={2.7} />
                <span className="wideLabel">{v}</span>
                <span className="miniLabel">
                  {["学习", "题库", "错题", "口语", "成就"][i]}
                </span>
                {i === 2 && p.wrong.length > 0 && <em>{p.wrong.length}</em>}
              </button>
            );
          })}
        </nav>
        <div className="brandLine" lang="en">
          A little smarter,
          <br /> byte by byte.
        </div>
        <button className="settings" onClick={() => pop("学习设置")}>
          <Settings /> 学习设置
        </button>
      </aside>
      <div className="mobile">
        <button
          className="mobileHome"
          aria-label="Bytey 小字节 · 首页"
          onClick={() => goto(0)}
        >
          Bytey
        </button>
        {stats}
        <button aria-label="学习设置" onClick={() => pop("学习设置")}>
          <Settings />
        </button>
      </div>
      <main className="center">
        {warn && <p>本次进度仅在当前页面有效，请允许本地存储。</p>}
        {page === 0 ? (
          <>
            <div className="row courseTop">
              <button onClick={() => pop("选择单元")}>
                <span className="courseBadge">
                  <CodeXml size={19} strokeWidth={3} />
                </span>
                前端面试训练
                <ChevronDown size={18} />
              </button>
              <button className="link" onClick={() => pop("选择单元")}>
                <Layers size={18} /> 单元目录
              </button>
            </div>
            <button className="sync-strip" onClick={() => pop("学习设置")}>
              <Cloud size={18} />
              <span>
                {cloud.user
                  ? cloud.user.name + " · " + cloud.status
                  : "游客练习 · 进度保存在本机"}
              </span>
              <b>{cloud.user ? "同步设置" : "启用云同步"}</b>
              <ChevronRight size={16} />
            </button>
            <section className="banner">
              <div className="hills">
                <i />
                <i />
                <i />
                <i />
              </div>
              <div className="sun" />
              <div className="cloud" />
              <div className="trees">
                <i />
                <i />
                <i />
              </div>
              <div className="relative">
                <b>
                  第 {p.unit + 1} 单元　·　{progress} / {unit.lessons.length} 关
                </b>
                <h1>{unit.name}</h1>
              </div>
              <button onClick={() => pop("单元指南")}>
                <BookOpen size={21} strokeWidth={2.6} />
                指南
              </button>
            </section>
            <div
              className="map"
              style={{ height: 223 + 111 * unit.lessons.length }}
            >
              <div className="path">
                {Array.from(
                  { length: Math.floor(unit.lessons.length * 7.8) - 1 },
                  (_, i) => {
                    const t = (i + 1) / 7.8;
                    return (
                      <i
                        key={i}
                        style={{
                          top: 125 + t * 111,
                          left: 50 - 17 * Math.sin((t * Math.PI) / 3) + "%",
                        }}
                      />
                    );
                  },
                )}
              </div>
              <img
                src={panda}
                alt="Bytey，一只喜欢编程的小熊猫"
                className="panda"
              />
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <span className={"grass g" + i} key={i}>
                  <i />
                  <i />
                  <i />
                </span>
              ))}
              {unit.lessons
                .map((_, i) => i)
                .toSpliced(3, 0, -1)
                .map((n, i) => {
                  const xy = {
                    left: 50 - 17 * Math.sin((i * Math.PI) / 3) + "%",
                    top: 125 + i * 111,
                  };
                  if (n < 0)
                    return (
                      <button
                        key="gift"
                        style={xy}
                        aria-label="奖励宝箱"
                        className={
                          "chest " +
                          (p.claimed.includes(p.unit) ? "claimed" : "")
                        }
                        onClick={() => pop("奖励宝箱")}
                      >
                        <span />
                        <b />
                        <i />
                        <Sparkles />
                      </button>
                    );
                  const I = nodeIcons[n % nodeIcons.length],
                    done = cleared(unit.lessons[n].ids),
                    current = n === first;
                  return (
                    <button
                      key={i}
                      aria-label={unit.lessons[n].title}
                      style={xy}
                      className={
                        "node " + (current ? "current" : done ? "done" : "")
                      }
                      onClick={() =>
                        current || done ? begin(n) : pop("关卡 " + (n + 1))
                      }
                    >
                      <span className="coin">
                        {done ? (
                          <Check size={36} strokeWidth={4} />
                        ) : (
                          <I
                            size={35}
                            strokeWidth={n === 2 ? 3.5 : 2.6}
                            fill={n === 0 || n === 4 ? "currentColor" : "none"}
                          />
                        )}
                      </span>
                      {current && n === 0 ? (
                        <b className="bubble">
                          {unit.lessons[n].ids.some((id) => p.done.includes(id))
                            ? "继续学习"
                            : "开始学习"}
                        </b>
                      ) : null}
                      <span className="nodeName">
                        {current && n > 0 && <strong>开始学习</strong>}
                        {unit.lessons[n].title}
                      </span>
                    </button>
                  );
                })}
            </div>
            <button
              className="nextUnit"
              onClick={() =>
                p.unit < units.length - 1 ? change(p.unit + 1) : goto(4)
              }
            >
              {p.unit < units.length - 1
                ? "下一单元 · " + units[p.unit + 1].name
                : "查看学习成就"}
              <ChevronRight />
            </button>
          </>
        ) : page === 4 ? (
          <>
            <h1>学习成就</h1>
            <section className="panel my-6">
              <h2>
                已掌握 {p.done.length} / {all.length} 题
              </h2>
              {bar(p.done.length, all.length)}
              <div className="row mt-4">
                <b>{xp} XP</b>
                <span>连续学习 {ready ? streak(p) : 0} 天</span>
              </div>
            </section>
            <Insights
              key={cloud.user?.id ?? "guest"}
              cloud={cloud}
              launch={launch}
            />
            {widgets}
          </>
        ) : (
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
                {["全部", "重点 20", "单选", "收藏", "P0", "已掌握"].map(
                  (f) => (
                    <button
                      key={f}
                      className={filter === f ? "on" : ""}
                      onClick={() => select(f)}
                    >
                      {f}
                    </button>
                  ),
                )}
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
            {matches.map((id) => (
              <div key={id} className="item">
                <button
                  onClick={() => launch([id], cards[id].title, page === 3)}
                >
                  <small>
                    {id} · {cards[id].p} ·{" "}
                    {page === 3 || !cards[id].options ? "口述" : "单选"}{" "}
                    {p.done.includes(id) ? " · ✓ 已掌握" : ""}
                  </small>
                  <b>{cards[id].title}</b>
                </button>
                <button aria-label="收藏" onClick={() => save(id)}>
                  <Bookmark
                    size={21}
                    fill={p.saved.includes(id) ? "#ffcc32" : "none"}
                  />
                </button>
              </div>
            ))}
          </>
        )}
      </main>
      <div className="right">
        {stats}
        {page !== 4 ? (
          widgets
        ) : (
          <section className="panel">
            <h2>单元进度</h2>
            {units.map((u, i) => (
              <button
                key={i}
                className="row w-full mt-5"
                onClick={() => change(i)}
              >
                {u.name}
                <b>
                  {u.lessons.filter((l) => cleared(l.ids)).length}/
                  {u.lessons.length}
                </b>
              </button>
            ))}
          </section>
        )}
      </div>
      {modal && (
        <Modal title={modal} close={closeSettings}>
          {modal === "选择单元" ? (
            units.map((u, i) => (
              <button className="unitRow" key={i} onClick={() => change(i)}>
                <span>
                  {i + 1}. {u.name}
                </span>
                <small>
                  {u.lessons.filter((l) => cleared(l.ids)).length}/
                  {u.lessons.length}
                </small>
                <ChevronRight size={18} />
              </button>
            ))
          ) : modal === "单元指南" ? (
            <>
              <p>每关答对全部题目后解锁下一关。也可从题库单独练习。</p>
              {unit.lessons.map((l, i) => (
                <button
                  key={i}
                  className="unitRow"
                  onClick={() => launch(l.ids, l.title)}
                >
                  <span>{l.title}</span>
                  {l.ids.length} 题<ChevronRight size={18} />
                </button>
              ))}
            </>
          ) : modal === "学习设置" ? (
            <>
              <div className="aboutBytey">
                <img src={panda} alt="Bytey，一只喜欢编程的小熊猫" />
                <div>
                  <h2>Bytey 小字节 · 3.0</h2>
                  <div lang="en">A little smarter, byte by byte.</div>
                </div>
              </div>
              <Account cloud={cloud} />
              {offline && (
                <section className="installPanel">
                  <h3>{standalone ? "已在独立窗口运行" : "添加到主屏幕"}</h3>
                  <p role="status">{offline}</p>
                  {!standalone &&
                    (install ? (
                      <button
                        className="link"
                        onClick={async () => {
                          try {
                            await install.prompt();
                          } finally {
                            setInstall(null);
                          }
                        }}
                      >
                        安装 Bytey
                      </button>
                    ) : (
                      <p>
                        iPhone 请用 Safari
                        打开，轻点「分享」→「添加到主屏幕」。安卓可在浏览器菜单中选择安装。
                      </p>
                    ))}
                </section>
              )}
              <h3>每日经验目标</h3>
              <div className="filters my-4">
                {[30, 50, 100, 150].map((goal) => (
                  <button
                    key={goal}
                    className={goal === p.goal ? "on" : ""}
                    onClick={() => record({ kind: "goal", value: goal })}
                  >
                    {goal} XP
                  </button>
                ))}
              </div>
              <p>
                每答对或自评掌握一题得 10
                XP。游客进度仅保存在本机，启用同步后可跨设备练习。打卡按设备本地日期记录。
              </p>
              <button className="cta w-full mt-6" onClick={closeSettings}>
                完成
              </button>
            </>
          ) : modal === "奖励宝箱" ? (
            <div className="text-center">
              <Gift className="mx-auto my-4 text-amber-500" size={52} />
              {p.claimed.includes(p.unit) ? (
                "本单元已领取 20 XP"
              ) : unit.lessons.slice(0, 3).every((l) => cleared(l.ids)) ? (
                <button
                  className="cta w-full"
                  onClick={() => {
                    record({ kind: "bonus", value: p.unit });
                    pop("");
                  }}
                >
                  领取 20 XP
                </button>
              ) : (
                "完成前三关即可领取 20 XP"
              )}
            </div>
          ) : (
            <div className="text-center">
              <LockKeyhole className="mx-auto mb-3" size={32} />
              <h2>{unit.lessons[Number(modal.split(" ").pop()) - 1].title}</h2>
              <p className="my-5">先掌握当前关卡，或从单元指南跳转练习。</p>
              <button className="cta w-full" onClick={() => begin(first)}>
                继续当前关卡
              </button>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
