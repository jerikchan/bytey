import {
  AudioLines,
  Square,
  Volume2,
  RotateCcw,
  Trash2,
  ChevronRight,
  History as HistoryIcon,
  Sparkles,
  LoaderCircle,
  Mic,
} from "lucide-react";
import { stats, type Mode } from "../../../../../packages/contracts/speaking";
import { repeatReference } from "../../../../../packages/contracts/speaking-question";
import { Result } from "./voice-result";
import { grade } from "./voice-utils";
import type { Props } from "./types";
import { useStudio } from "./use-studio";
const time = (ms: number) =>
  Math.floor(ms / 60000) +
  ":" +
  String(Math.floor(ms / 1000) % 60).padStart(2, "0");
export function Studio(props: Props & { mode: Mode }) {
  const { q, mode, member } = props;
  const reference = repeatReference(q);
  const {
    clip,
    url,
    task,
    error,
    history,
    selected,
    draft,
    bars,
    ms,
    ready,
    rec,
    player,
    recording,
    busy,
    select,
    current,
    reviewing,
    say,
    start,
    send,
    remove,
    blocked,
    deleteLocal,
    old,
    completed,
    refresh,
    updateDraft,
    selectHistory,
  } = useStudio(props);
  return (
    <>
      {mode === "interview" && q.speaking && (
        <div className="speaking-goal">
          <b>建议回答 {q.speaking.seconds} 秒</b>
        </div>
      )}
      {mode === "repeat" && (
        <div className="listen-card">
          <p lang="en">{reference}</p>
          <div>
            <button disabled={busy} onClick={() => say(reference, 1)}>
              <Volume2 size={17} /> 播放示范
            </button>
            <button disabled={busy} onClick={() => say(reference, 0.75)}>
              慢速播放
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
            <b aria-live="polite">{task || (clip ? "再录一次" : "开始录音")}</b>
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
                  onClick={deleteLocal}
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
            {member ? "录音仅在提交转写时上传。" : "登录后可转写与评测。"}
          </p>
          <details className="voice-privacy">
            <summary>录音与隐私</summary>
            <p className="voice-note">
              本机每题每种模式保留最新录音，最多 16 条。每次转写占用 1
              次额度，云端仅保存转写、指标和反馈。
            </p>
          </details>
        </>
      )}
      {member && (
        <div className="voice-quota">
          <span>
            {history
              ? "今日剩余 " + history.left + " / " + history.max + " 次转写"
              : "云端评测"}
          </span>
          <button disabled={busy} onClick={refresh}>
            刷新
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
                  onChange={(e) => updateDraft(e.target.value)}
                />
              </label>
              <p className="voice-note">
                评测使用校对后的文本；原始转写会保留。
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
            reference={reference}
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
              onClick={() => selectHistory(t)}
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
              <b>{grade(t, reference) ?? "待评测"}</b>
              <ChevronRight size={16} />
            </button>
          ))}
        </details>
      )}
    </>
  );
}
