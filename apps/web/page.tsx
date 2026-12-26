import { useSearch, useNavigate } from "@tanstack/react-router";

import type { Mode } from "../../packages/contracts/speaking";
import { Account, Insights, useStudy } from "./cloud";

import { lazy, useEffect, useRef, useState } from "react";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import {
  manifestOptions,
  questionOptions,
  studyIndexOptions,
  queryClient,
} from "../../packages/query/client";
import { ManifestGate, Region } from "./region";
import {
  Block,
  PathSkeleton,
  StatsSkeleton,
  ProgressSkeleton,
  PhraseSkeleton,
  ListSkeleton,
  QuizSkeleton,
} from "./home-skeleton";
const Quiz = lazy(() => import("./quiz"));
const QuestionList = lazy(() => import("./question-list"));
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
  LockKeyhole,
  Dumbbell,
  Target,
  ArrowRight,
  Headphones,
  Gift,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { date, streak, play, type Game } from "./course";
const nav = ["学习路径", "全部题库", "错题复习", "英语口语", "学习成就"];
const icons = [House, Layers, RotateCcw, Mic, Trophy];
const nodeIcons = [Star, BookOpen, CodeXml, Dumbbell, Trophy];

const panda = "/panda.webp";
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
  const { data: manifest } = useQuery(manifestOptions);
  const cloud = useStudy(manifest, !!game);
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
  const units = manifest?.units ?? [];
  const all = units.flatMap((u) => u.lessons.flatMap((l) => l.ids));
  const unit = units[p.unit] ?? units[0],
    d = p.days[today] || { xp: 0, n: 0, voice: 0 },
    xp = Object.values(p.days).reduce((s, x) => s + x.xp, 0);
  const cleared = (ids: string[]) => ids.every((i) => p.done.includes(i));
  const first = unit?.lessons.findIndex((l) => !cleared(l.ids)) ?? -1;
  const progress = unit?.lessons.filter((l) => cleared(l.ids)).length ?? 0;
  function goto(i: number, f = "全部") {
    void navigate({ to: "/", search: { tab: i } });
    find("");
    select(f);
    pop("");
    window.scrollTo(0, 0);
  }
  function launch(ids: string[], name: string, oral = false, loadIds = ids) {
    if (!ready || !manifest) return;
    if (!ids.length) return;
    window.speechSynthesis?.cancel();
    void queryClient.prefetchQuery(questionOptions(manifest.revision, loadIds));
    setGame({ ids, loadIds, revision: manifest.revision, name, oral });
    pop("");
    window.scrollTo(0, 0);
  }
  function begin(n: number) {
    const l = unit?.lessons[n];
    if (!l) return;
    const left = l.ids.filter((i) => !p.done.includes(i));
    launch(left.length ? left : l.ids, l.title, false, l.ids);
  }
  function mark(
    id: string,
    ok: boolean,
    oral: boolean,
    choice: number,
    ms: number,
    version: number,
  ) {
    day(date());
    record({
      kind: "answer",
      id,
      ok,
      oral,
      choice,
      ms,
      version,
    });
  }
  function save(id: string) {
    record({ kind: "save", id, on: !p.saved.includes(id) });
  }
  function change(i: number) {
    if (!ready) return;
    record({ kind: "unit", value: i });
    goto(0);
  }
  const stats = !ready ? (
    <StatsSkeleton />
  ) : (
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
  // Prefetch only a single lesson, after the initial page is usable. On launch
  // the detail request and lazy quiz bundle start in parallel. Slow/data-saver
  // connections skip speculative downloads.
  const activeLesson =
    game && unit
      ? unit.lessons.findIndex((l) => l.ids.some((id) => game.ids.includes(id)))
      : -1;
  const nextLesson = game
    ? activeLesson >= 0
      ? unit?.lessons[activeLesson + 1]
      : undefined
    : unit?.lessons[Math.max(0, first)];
  const prefetchIds = nextLesson?.ids.join(",") ?? "";
  useEffect(() => {
    if (!manifest) return;
    if (page !== 0 && page !== 4)
      void queryClient.prefetchQuery(studyIndexOptions(manifest.revision));
    const conn = (
      navigator as Navigator & {
        connection?: { saveData?: boolean; effectiveType?: string };
      }
    ).connection;
    if (
      !ready ||
      !prefetchIds ||
      (page !== 0 && !game) ||
      conn?.saveData ||
      /2g/.test(conn?.effectiveType ?? "")
    )
      return;
    const timer = setTimeout(() => {
      void queryClient.prefetchQuery(
        questionOptions(manifest.revision, prefetchIds.split(",")),
      );
    }, 1500);
    return () => clearTimeout(timer);
  }, [manifest, ready, page, prefetchIds, game]);
  const exit = () => {
    setGame(null);
    window.scrollTo(0, 0);
  };
  if (game)
    return (
      <Region fallback={<QuizSkeleton exit={exit} />} exit={exit}>
        <Quiz
          member={cloud.user?.id}
          initial={voiceMode}
          game={game}
          mark={mark}
          exit={exit}
          save={save}
          saved={p.saved}
        />
      </Region>
    );
  const quests = [
    { icon: Zap, label: "获得 " + p.goal + " XP", v: d.xp, m: p.goal },
    { icon: Target, label: "完成 5 道练习", v: d.n, m: 5 },
    { icon: Mic, label: "练习 2 次英文口述", v: d.voice, m: 2 },
  ];
  const progressWidgets = ready ? (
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
    </>
  ) : cloud.progressError ? (
    <section className="panel">
      <p>学习进度暂时无法加载。</p>
      <button className="link" onClick={cloud.retryProgress}>
        重试
      </button>
    </section>
  ) : (
    <ProgressSkeleton />
  );
  const widgets = (
    <>
      {progressWidgets}
      <Region
        key={String(manifest?.revision) + ":" + shift}
        fallback={<PhraseSkeleton />}
      >
        <ManifestGate>
          {manifest && (
            <Phrase
              revision={manifest.revision}
              id={manifest.phrases[shift % manifest.phrases.length]}
              rotate={() => rotate(shift + 1)}
            />
          )}
        </ManifestGate>
      </Region>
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
        <Region
          key={"center-" + page + ":" + (manifest?.revision ?? "pending")}
          fallback={page === 0 ? <PathSkeleton /> : <ListSkeleton />}
        >
          <ManifestGate>
            {warn && <p>本次进度仅在当前页面有效，请允许本地存储。</p>}
            {page !== 0 && cloud.progressError && (
              <section className="region-error">
                <p>学习进度暂时无法加载。可浏览题库，恢复后即可练习。</p>
                <button className="link" onClick={cloud.retryProgress}>
                  重试
                </button>
              </section>
            )}
            {manifest &&
              unit &&
              (page === 0 ? (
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
                  <button
                    className="sync-strip"
                    onClick={() => pop("学习设置")}
                  >
                    <Cloud size={18} />
                    <span>
                      {!ready ? (
                        cloud.progressError ? (
                          "进度暂时无法加载"
                        ) : (
                          <span role="status" aria-label="正在读取学习进度">
                            <Block width={125} height={12} />
                          </span>
                        )
                      ) : cloud.user ? (
                        cloud.user.name + " · " + cloud.status
                      ) : (
                        "游客练习 · 进度保存在本机"
                      )}
                    </span>
                    <b>
                      {!ready
                        ? "学习设置"
                        : cloud.user
                          ? "同步设置"
                          : "启用云同步"}
                    </b>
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
                        第 {p.unit + 1} 单元　·　{ready ? progress : "–"} /{" "}
                        {unit.lessons.length} 关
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
                                left:
                                  50 - 17 * Math.sin((t * Math.PI) / 3) + "%",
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
                              disabled={!ready}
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
                          done = ready && cleared(unit.lessons[n].ids),
                          current = ready && n === first;
                        return (
                          <button
                            key={i}
                            disabled={!ready}
                            aria-label={unit.lessons[n].title}
                            onPointerEnter={() => {
                              if (current || done)
                                void queryClient.prefetchQuery(
                                  questionOptions(
                                    manifest.revision,
                                    unit.lessons[n].ids,
                                  ),
                                );
                            }}
                            onFocus={() => {
                              if (current || done)
                                void queryClient.prefetchQuery(
                                  questionOptions(
                                    manifest.revision,
                                    unit.lessons[n].ids,
                                  ),
                                );
                            }}
                            style={xy}
                            className={
                              "node " +
                              (current ? "current" : done ? "done" : "")
                            }
                            onClick={() =>
                              current || done
                                ? begin(n)
                                : pop("关卡 " + (n + 1))
                            }
                          >
                            <span className="coin">
                              {done ? (
                                <Check size={36} strokeWidth={4} />
                              ) : (
                                <I
                                  size={35}
                                  strokeWidth={n === 2 ? 3.5 : 2.6}
                                  fill={
                                    n === 0 || n === 4 ? "currentColor" : "none"
                                  }
                                />
                              )}
                            </span>
                            {current && n === 0 ? (
                              <b className="bubble">
                                {unit.lessons[n].ids.some((id) =>
                                  p.done.includes(id),
                                )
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
                    disabled={!ready}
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
                  {ready ? (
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
                  ) : (
                    <ProgressSkeleton />
                  )}
                  {ready ? (
                    <Region fallback={<PhraseSkeleton />}>
                      <Insights
                        revision={manifest.revision}
                        key={cloud.user?.id ?? "guest"}
                        cloud={cloud}
                        launch={launch}
                      />
                    </Region>
                  ) : null}
                  {widgets}
                </>
              ) : manifest ? (
                <Region key={"list-" + page} fallback={<ListSkeleton />}>
                  <QuestionList
                    manifest={manifest}
                    page={page}
                    p={p}
                    ready={ready}
                    progressError={cloud.progressError}
                    retryProgress={cloud.retryProgress}
                    query={query}
                    find={find}
                    filter={filter}
                    select={select}
                    voiceMode={voiceMode}
                    setVoiceMode={setVoiceMode}
                    goto={goto}
                    launch={launch}
                    save={save}
                  />
                </Region>
              ) : null)}
          </ManifestGate>
        </Region>
      </main>
      <div className="right">
        {stats}
        {page !== 4 ? (
          widgets
        ) : ready ? (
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
                  {ready ? u.lessons.filter((l) => cleared(l.ids)).length : "–"}
                  /{u.lessons.length}
                </b>
              </button>
            ))}
          </section>
        ) : (
          <ProgressSkeleton />
        )}
      </div>
      {modal && (
        <Modal title={modal} close={closeSettings}>
          {modal !== "学习设置" && !manifest ? (
            <ListSkeleton />
          ) : modal === "选择单元" ? (
            units.map((u, i) => (
              <button
                disabled={!ready}
                className="unitRow"
                key={i}
                onClick={() => change(i)}
              >
                <span>
                  {i + 1}. {u.name}
                </span>
                <small>
                  {ready ? u.lessons.filter((l) => cleared(l.ids)).length : "–"}
                  /{u.lessons.length}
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
                  disabled={!ready}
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
                    disabled={!ready}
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

function Phrase({
  revision,
  id,
  rotate,
}: {
  revision: number;
  id: string;
  rotate: () => void;
}) {
  const { data } = useSuspenseQuery(questionOptions(revision, [id]));
  const phrase = data[id].q;
  return (
    <section className="panel phrase">
      <div className="row">
        <h2>
          <Headphones size={21} /> 面试英语
        </h2>
        <button
          aria-label="换一句"
          onClick={() => {
            window.speechSynthesis?.cancel();
            rotate();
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
  );
}
