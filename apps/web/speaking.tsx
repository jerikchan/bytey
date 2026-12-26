"use client";
import { useEffect, useRef, useState } from "react";
import {
  AudioLines,
  Mic,
  Square,
  Volume2,
  RotateCcw,
  Trash2,
  ChevronRight,
  History as HistoryIcon,
  Sparkles,
  LoaderCircle,
} from "lucide-react";
import {
  align,
  stats,
  type Attempt,
  type History,
  type Mode,
} from "../../packages/contracts/speaking";
import {
  capture,
  convert,
  storeClip,
  loadClip,
  eraseClip,
  type Clip,
} from "./recorder";
import { cards, versions } from "./course";
import { request } from "../../packages/query/client";
type Listen = (s: string, speed?: number) => void;
const time = (ms: number) =>
  Math.floor(ms / 60000) +
  ":" +
  String(Math.floor(ms / 1000) % 60).padStart(2, "0");
const labels = {
  technical: "技术与任务",
  clarity: "清晰度",
  grammar: "语法",
  structure: "结构",
  fluency: "节奏估计",
};
const emptyBars = () => Array.from({ length: 45 }, () => 0);
function grade(r: Attempt, ref: string) {
  return r.mode === "repeat" ? align(ref, r.original).score : r.report?.overall;
}
function Result({
  item,
  previous,
  reference,
  listen,
}: {
  item: Attempt;
  previous?: Attempt;
  reference: string;
  listen: Listen;
}) {
  const r = item.report,
    compare = item.mode === "repeat" ? align(reference, item.original) : null;
  const value = compare?.score ?? r?.overall;
  const last = previous && grade(previous, reference);
  const metrics = stats(item.original, item.ms);
  return (
    <div className="voice-result">
      {value !== undefined && (
        <div className="voice-score">
          <b>
            {value}
            <small> / 100</small>
          </b>
          <span>{compare ? "跟读匹配度" : "面试练习分"}</span>
          {last !== undefined && (
            <em>
              较上次 {value > last ? "+" : ""}
              {value - last}
            </em>
          )}
        </div>
      )}
      <div className="voice-metrics">
        <b>{metrics.count} 词</b>
        <b>{metrics.wpm} 词/分</b>
        <b>{item.pauses} 次长停顿</b>
        <b>{metrics.fillers} 个填充词</b>
      </div>
      {compare && (
        <>
          <h3>逐词对照</h3>
          <div className="word-grid">
            {compare.pairs.map((p, i) => (
              <button
                key={i}
                className={"word-" + p.kind}
                onClick={() => listen(p.expected || p.heard, 0.75)}
              >
                {p.kind === "extra" ? "+" : ""}
                {p.expected || p.heard}
                {p.kind === "change" && <small>听成 {p.heard}</small>}
              </button>
            ))}
          </div>
          <p className="voice-note">
            绿色匹配 · 橙色有差异 · 红色漏词 ·
            ＋多读。点词慢听。匹配度按转写词差计算，不能判断音素发音。
          </p>
        </>
      )}
      {r && (
        <>
          <div className="score-lines">
            {(Object.keys(labels) as (keyof typeof labels)[]).map((k) => (
              <div key={k}>
                <span>{labels[k]}</span>
                <i>
                  <i style={{ width: r.scores[k] + "%" }} />
                </i>
                <b>{r.scores[k]}</b>
              </div>
            ))}
          </div>
          <p className="coach-focus">{r.strength}</p>
          {!!r.missing.length && (
            <>
              <h3>下一次补充</h3>
              {r.missing.map((x, i) => (
                <p key={i}>· {x}</p>
              ))}
            </>
          )}
          {!!r.corrections.length && (
            <>
              <h3>表达纠正</h3>
              {r.corrections.map((x, i) => (
                <div className="coach-edit" key={i}>
                  <del>{x.original}</del>
                  <button onClick={() => listen(x.improved)}>
                    <Volume2 size={16} />
                    {x.improved}
                  </button>
                  <small>{x.reason}</small>
                </div>
              ))}
            </>
          )}
          <h3>更自然的回答</h3>
          <button className="coach-say" onClick={() => listen(r.better)}>
            <Volume2 size={18} />
            {r.better}
          </button>
          <h3>面试官追问</h3>
          <button className="coach-say" onClick={() => listen(r.follow)}>
            <Volume2 size={18} />
            {r.follow}
          </button>
          {r.vocabulary.length > 0 && (
            <div className="word-grid">
              {r.vocabulary.map((w, i) => (
                <button key={i} onClick={() => listen(w, 0.75)}>
                  {w}
                </button>
              ))}
            </div>
          )}
          <details>
            <summary>练习分怎么算？</summary>技术与任务 35%、清晰度
            20%、语法、结构、节奏各
            15%。节奏由语速、长停顿和转写中的填充词估算，短回答波动较大。AI
            反馈供练习参考，不判断口音。
          </details>
        </>
      )}
      <details>
        <summary>查看原始转写</summary>
        {item.original}
        {item.transcript && item.transcript !== item.original && (
          <p>校对后 · {item.transcript}</p>
        )}
      </details>
    </div>
  );
}
export function VoiceTabs({
  mode,
  choose,
  disabled,
}: {
  mode: Mode;
  choose: (m: Mode) => void;
  disabled?: boolean;
}) {
  return (
    <div className="voice-tabs">
      {(["interview", "repeat"] as Mode[]).map((m) => (
        <button
          key={m}
          disabled={disabled}
          aria-pressed={m === mode}
          onClick={() => choose(m)}
        >
          {m === "interview" ? <Mic size={17} /> : <AudioLines size={17} />}
          {m === "interview" ? "面试回答" : "听句跟读"}
        </button>
      ))}
    </div>
  );
}
type Props = {
  qid: string;
  member?: string;
  listen: Listen;
  initial: Mode;
  onBusy: (b: boolean) => void;
};
export function Speaking(props: Props) {
  const [mode, choose] = useState(props.initial),
    [busy, block] = useState(false);
  return (
    <section className="voice-panel">
      <VoiceTabs mode={mode} choose={choose} disabled={busy} />
      <Studio
        {...props}
        mode={mode}
        key={mode}
        onBusy={(v) => {
          props.onBusy(v);
          block(v);
        }}
      />
    </section>
  );
}
function Studio({ qid, member, listen, mode, onBusy }: Props & { mode: Mode }) {
  const q = cards[qid],
    version = versions[qid] || 1,
    owner = member || "guest";
  const key = [owner, qid, version, mode].join(":");
  const [clip, save] = useState<Clip>(),
    [url, setUrl] = useState(""),
    [task, work] = useState(""),
    [error, note] = useState(""),
    [history, setHistory] = useState<History>(),
    [selected, pick] = useState<Attempt>(),
    [draft, edit] = useState(""),
    [bars, draw] = useState(emptyBars),
    [ms, tick] = useState(0),
    [ready, loaded] = useState(false);
  const active = useRef(false),
    rec = useRef<Awaited<ReturnType<typeof capture>> | null>(null),
    player = useRef<HTMLAudioElement>(null),
    seq = useRef(0);
  const recording = task === "录音中",
    busy = !!task;
  const params = { member: owner, qid, version: String(version), mode };
  function status(s: string) {
    if (active.current) {
      work(s);
      onBusy(!!s);
    }
  }
  function select(item?: Attempt) {
    pick(item);
    edit(item?.original || "");
  }
  async function fetchHistory() {
    if (!member || !navigator.onLine) return;
    const n = ++seq.current;
    try {
      const h = await request<History>(
        "speaking/history?" + new URLSearchParams(params),
      );
      if (active.current && seq.current === n) setHistory(h);
    } catch {
      if (active.current && n === seq.current)
        note("暂时无法获取评测记录，请检查网络和登录状态。");
    }
  }
  useEffect(() => {
    active.current = true;
    void loadClip(key)
      .then((c) => {
        if (active.current) save(c);
      })
      .catch(() => note("浏览器未提供本机存储，离开此页后录音将丢失。"))
      .finally(() => loaded(true));
    void fetchHistory();
    window.addEventListener("online", fetchHistory);
    return () => {
      active.current = false;
      seq.current++;
      rec.current?.dispose();
      window.removeEventListener("online", fetchHistory);
      window.speechSynthesis?.cancel();
    };
  }, []);
  useEffect(() => {
    if (!clip) {
      setUrl("");
      return;
    }
    const src = URL.createObjectURL(clip.audio);
    setUrl(src);
    return () => URL.revokeObjectURL(src);
  }, [clip]);
  const current = selected ?? history?.items.find((t) => t.take === clip?.take);
  const old =
    current &&
    history?.items.find(
      (t) => t.created < current.created && grade(t, q.say) !== undefined,
    );
  const completed = current?.mode === "repeat" || !!current?.report;
  const reviewing = !!selected && selected.take !== clip?.take;
  const say = (s: string, rate?: number) => {
    player.current?.pause();
    listen(s, rate);
  };
  async function start() {
    note("");
    window.speechSynthesis?.cancel();
    player.current?.pause();
    draw(emptyBars());
    tick(0);
    status("正在开启麦克风");
    try {
      const handle = await capture(
        (v, t) => {
          draw((old) => [...old.slice(1), v]);
          tick(t);
        },
        async (blob, interrupted) => {
          if (!active.current) return;
          status("正在保存录音");
          try {
            if (!blob) throw Error("未收到音频，请重新录制。");
            const c = {
              ...(await convert(blob)),
              take: crypto.randomUUID(),
              key,
              owner,
              created: Date.now(),
            };
            if (!active.current) return;
            save(c);
            select();
            if (interrupted) note("录音被中断，已保留录到的部分。");
            try {
              await storeClip(c);
            } catch {
              note("本机空间不足，离开前请先完成回听。");
            }
          } catch (e) {
            note(
              e instanceof DOMException
                ? "录音无法解码，请换用系统浏览器。"
                : (e as Error).message,
            );
          } finally {
            status("");
          }
        },
      );
      if (!active.current) {
        handle.dispose();
        return;
      }
      rec.current = handle;
      status("录音中");
    } catch (e) {
      note((e as Error).message);
      status("");
    }
  }
  async function renewTake(take: string) {
    if (!clip || clip.take !== take || !active.current) return;
    const next = { ...clip, take: crypto.randomUUID() };
    save(next);
    await storeClip(next).catch(() => {});
  }
  async function send(phase: "transcribe" | "evaluate") {
    if (
      !member ||
      (!clip && phase === "transcribe") ||
      (!current && phase === "evaluate")
    )
      return;
    note("");
    status(phase === "transcribe" ? "正在识别英文" : "教练正在分析回答");
    try {
      const asr = phase === "transcribe";
      const path = asr
        ? "transcribe?" +
          new URLSearchParams({
            ...params,
            take: clip!.take,
            pauses: String(clip!.pauses),
          })
        : "evaluate";
      const res = await fetch("/api/speaking/" + path, {
        method: "POST",
        headers: {
          "content-type": asr ? "audio/wav" : "application/json",
          "x-bytey": "3",
        },
        signal: AbortSignal.timeout(70000),
        body: asr
          ? clip!.audio
          : JSON.stringify({
              member,
              take: current!.take,
              transcript: selected ? draft : current!.original,
            }),
      });
      const data = await res.json().catch(() => null);
      if (asr && res.status === 503 && data?.retry) await renewTake(clip!.take);
      if (!res.ok || !data?.take)
        throw Error(data?.error || "服务暂不可用，请稍后刷新记录。");
      if (active.current) select(data);
    } catch (e) {
      note(
        e instanceof TypeError || e instanceof DOMException
          ? "网络异常，请先刷新记录或重试。"
          : (e as Error).message,
      );
    } finally {
      status("");
      void fetchHistory();
    }
  }
  async function remove(item: Attempt) {
    if (!confirm("删除这次云端转写和评测？本机录音需单独删除。")) return;
    status("正在删除");
    try {
      await request("speaking/delete", { member, take: item.take });
      setHistory(
        (h) =>
          h && { ...h, items: h.items.filter((x) => x.take !== item.take) },
      );
      if (item.take === current?.take) select();
      await renewTake(item.take);
      note("云端记录已删除。");
    } catch {
      note("删除失败，请联网重试。");
    } finally {
      status("");
    }
  }
  const blocked = !history?.available || !history.left;
  return (
    <>
      {mode === "repeat" && (
        <div className="listen-card">
          <p lang="en">{q.say}</p>
          <div>
            <button disabled={busy} onClick={() => say(q.say, 1)}>
              <Volume2 size={17} /> 听示范
            </button>
            <button disabled={busy} onClick={() => say(q.say, 0.75)}>
              0.75× 慢听
            </button>
          </div>
        </div>
      )}
      {reviewing && !busy ? (
        <button className="voice-back" onClick={() => select()}>
          ← 返回本次录音
        </button>
      ) : (
        <>
          <div className={"recorder" + (recording ? " recording" : "")}>
            <small>
              {recording
                ? "正在聆听"
                : mode === "repeat"
                  ? "听完后，用英语跟读上面的句子"
                  : "用英语回答，先说结论再解释原因"}
            </small>
            <div className="wave" aria-hidden="true">
              {bars.map((v, i) => (
                <i
                  key={i}
                  style={{
                    height: recording
                      ? 4 + Math.round(v * 38)
                      : 4 + (i % 3) * 2,
                  }}
                />
              ))}
            </div>
            <button
              className="mic-pad"
              disabled={!ready || (busy && !recording)}
              aria-label={
                recording ? "停止录音" : clip ? "重新录音" : "开始录音"
              }
              onClick={() => (recording ? rec.current?.stop() : void start())}
            >
              {recording ? (
                <Square fill="currentColor" size={23} />
              ) : busy ? (
                <LoaderCircle className="voice-spinner" />
              ) : clip ? (
                <RotateCcw size={26} />
              ) : (
                <Mic size={29} />
              )}
            </button>
            <b aria-live="polite">{task || (clip ? "再录一次" : "点击录音")}</b>
            <small>{time(recording ? ms : clip?.ms || 0)} / 2:00</small>
          </div>
          {clip && !recording && (
            <>
              <div className="playback">
                <audio
                  ref={player}
                  aria-label="我的录音"
                  controls
                  src={url || undefined}
                  onPlay={() => window.speechSynthesis?.cancel()}
                />
                <button
                  aria-label="删除本机录音"
                  disabled={busy}
                  onClick={async () => {
                    if (!confirm("删除本题当前模式的本机录音？")) return;
                    try {
                      await eraseClip(key);
                      save(undefined);
                      select();
                      note("");
                    } catch {
                      note("删除失败，请重试。");
                    }
                  }}
                >
                  <Trash2 size={19} />
                </button>
              </div>
              {!current && member && (
                <button
                  className="coach-submit"
                  disabled={busy || blocked}
                  onClick={() => send("transcribe")}
                >
                  <AudioLines size={19} />
                  {history && blocked ? "今日额度不足或服务不可用" : "提交转写"}
                </button>
              )}
            </>
          )}
          <p className="voice-note">
            {member
              ? "提交后才上传，云端仅保存转写、指标和反馈。每次转写请求占用 1 次额度。"
              : "游客可录音回听和自评。登录后可使用云端转写与评测。"}
            本机每题每种模式保留最新录音，最多 16 条。
          </p>
        </>
      )}
      {member && (
        <div className="voice-quota">
          <span>
            {history
              ? "今日剩余 " + history.left + " / " + history.max + " 次转写"
              : "云端评测"}
          </span>
          <button
            disabled={busy}
            onClick={() => {
              note("");
              void fetchHistory();
            }}
          >
            刷新记录
          </button>
        </div>
      )}
      {error && (
        <p role="status" className="voice-notice">
          {error}
        </p>
      )}
      {current && !recording && (
        <>
          {!completed && (
            <div className="voice-draft">
              <label>
                校对转写
                <textarea
                  maxLength={3200}
                  disabled={busy}
                  value={selected ? draft : current.original}
                  onChange={(e) => {
                    pick(current);
                    edit(e.target.value);
                  }}
                />
              </label>
              <p className="voice-note">
                可修正专业术语。教练将根据校对后的回答评测，原始转写会保留。
              </p>
              <button
                className="coach-submit"
                disabled={
                  busy ||
                  stats(selected ? draft : current.original, current.ms).count <
                    3
                }
                onClick={() => {
                  void send("evaluate");
                }}
              >
                <Sparkles size={18} />
                {busy ? task : "确认并评测"}
              </button>
            </div>
          )}
          <Result
            item={current}
            previous={old}
            reference={q.say}
            listen={say}
          />
          <button
            className="voice-delete"
            disabled={busy}
            onClick={() => remove(current)}
          >
            <Trash2 size={14} /> 删除本次云端记录
          </button>
        </>
      )}
      {!!history?.items.length && (
        <details className="voice-log">
          <summary>
            <HistoryIcon size={16} /> 本题记录 · 最近 {history.items.length} 次
          </summary>
          {history.items.map((t) => (
            <button
              key={t.take}
              disabled={busy}
              onClick={() => {
                select(t);
                note("");
              }}
            >
              <span>
                {new Date(t.created).toLocaleString("zh-CN", {
                  month: "numeric",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}{" "}
                · {time(t.ms)}
              </span>
              <b>{grade(t, q.say) ?? "待评测"}</b>
              <ChevronRight size={16} />
            </button>
          ))}
        </details>
      )}
    </>
  );
}
