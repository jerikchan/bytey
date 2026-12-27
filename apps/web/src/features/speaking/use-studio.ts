import { useEffect, useRef, useState } from "react";
import {
  type Attempt,
  type History,
  type Mode,
} from "../../../../../packages/contracts/speaking";
import {
  capture,
  convert,
  storeClip,
  loadClip,
  eraseClip,
  type Clip,
} from "./recorder";
import { rpc, api, queryClient } from "../../../../../packages/query/client";
import type { Props } from "./types";
import { repeatReference } from "../../../../../packages/contracts/speaking-question";
import { grade } from "./voice-utils";
const emptyBars = () => Array.from({ length: 45 }, () => 0);
export function useStudio({
  qid,
  q,
  version,
  voiceVersions = [],
  member,
  listen,
  mode,
  onBusy,
}: Props & { mode: Mode }) {
  const owner = member || "guest";
  const key = [owner, qid, version, mode].join(":");
  const compatibleKeys = voiceVersions.map((v) =>
    [owner, qid, v, mode].join(":"),
  );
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
      const h = await queryClient.fetchQuery(
        api.speaking.history.queryOptions({
          input: { member: member!, qid, version, mode },
          staleTime: 0,
          networkMode: "always",
        }),
      );
      if (active.current && seq.current === n) setHistory(h);
    } catch {
      if (active.current && n === seq.current)
        note("暂时无法获取评测记录，请检查网络和登录状态。");
    }
  }
  useEffect(() => {
    active.current = true;
    void Promise.all([key, ...compatibleKeys].map(loadClip))
      .then((clips) => {
        const c = clips
          .filter((c): c is Clip => !!c)
          .sort((a, b) => b.created - a.created)[0];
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
      (t) =>
        t.created < current.created &&
        grade(t, repeatReference(q)) !== undefined,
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
              await Promise.all(compatibleKeys.map(eraseClip));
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
      const data = asr
        ? await rpc.speaking
            .transcribe({
              member: member!,
              qid,
              version: Number(clip!.key.split(":").at(-2)),
              mode,
              take: clip!.take,
              pauses: clip!.pauses,
              audio: new File([clip!.audio], "recording.wav", {
                type: "audio/wav",
              }),
            })
            .catch(async (error) => {
              if (error.code === "SERVICE_UNAVAILABLE" && error.data?.retry)
                await renewTake(clip!.take);
              throw error;
            })
        : await rpc.speaking.evaluate({
            member: member!,
            take: current!.take,
            transcript: selected ? draft : current!.original,
          });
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
      await rpc.speaking.delete({ member: member!, take: item.take });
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
  async function deleteLocal() {
    if (!confirm("删除本题当前模式的本机录音？")) return;
    try {
      await Promise.all([key, ...compatibleKeys].map(eraseClip));
      save(undefined);
      select();
      note("");
    } catch {
      note("删除失败，请重试。");
    }
  }
  function refresh() {
    note("");
    void fetchHistory();
  }
  function updateDraft(value: string) {
    pick(current);
    edit(value);
  }
  function selectHistory(item: Attempt) {
    select(item);
    note("");
  }
  return {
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
  };
}
