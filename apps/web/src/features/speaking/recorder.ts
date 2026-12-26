import Dexie, { type Table } from "dexie";
import { maxSeconds } from "../../../../../packages/contracts/speaking";

export type Clip = {
  key: string;
  owner: string;
  take: string;
  audio: Blob;
  ms: number;
  pauses: number;
  created: number;
};
let clips: Table<Clip, string>;
function storage() {
  if (!clips) {
    const db = new Dexie("bytey-voice");
    db.version(1).stores({ clips: "key,owner,created" });
    clips = db.table("clips");
  }
  return clips;
}
export const loadClip = (key: string) => storage().get(key);
export const eraseClip = (key: string) => storage().delete(key);
export const eraseUserClips = (owner: string) =>
  storage().where("owner").equals(owner).delete();
export async function storeClip(clip: Clip) {
  const db = storage();
  await db.put(clip);
  const old = await db.where("owner").equals(clip.owner).sortBy("created");
  if (old.length > 16) await db.bulkDelete(old.slice(0, -16).map((x) => x.key));
}
// Decode on device, then write a canonical 16 kHz mono PCM WAV so the Worker
// can enforce duration from the payload, independent of container or client clocks.
export async function convert(recording: Blob) {
  const rate = 16000;
  const ctx = new OfflineAudioContext(1, 1, rate);
  const samples = await ctx.decodeAudioData(await recording.arrayBuffer());
  const n = Math.min(rate * maxSeconds, samples.length);
  if (n < rate) throw Error("录音不足 1 秒，请再试一次。");
  const bytes = new ArrayBuffer(44 + n * 2),
    view = new DataView(bytes);
  const str = (i: number, s: string) =>
    [...s].forEach((c, k) => view.setUint8(i + k, c.charCodeAt(0)));
  str(0, "RIFF");
  view.setUint32(4, n * 2 + 36, true);
  str(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  str(36, "data");
  view.setUint32(40, n * 2, true);
  const ch = Array.from({ length: samples.numberOfChannels }, (_, k) =>
    samples.getChannelData(k),
  );
  const energy: number[] = [];
  for (let i = 0; i < n; i++) {
    let v = 0;
    for (let k = 0; k < ch.length; k++) v += ch[k][i] / ch.length;
    view.setInt16(
      44 + i * 2,
      Math.round(Math.min(1, Math.max(-1, v)) * 32767),
      true,
    );
    const j = Math.floor(i / 800);
    energy[j] = (energy[j] || 0) + (v * v) / 800;
  }
  const peak = Math.max(...energy);
  if (peak < 0.00001) throw Error("没有听到声音，请检查麦克风后重录。");
  let pauses = 0,
    last = -1;
  for (let j = 0; j < energy.length; j++)
    if (energy[j] > Math.max(0.000008, peak * 0.004)) {
      if (last >= 0 && j - last > 24) pauses++;
      last = j;
    }
  return {
    audio: new Blob([bytes], { type: "audio/wav" }),
    ms: Math.round(n / 16),
    pauses,
  };
}

export async function capture(
  onLevel: (v: number, ms: number) => void,
  onStop: (audio: Blob | null, interrupted: boolean) => void,
) {
  if (
    !navigator.mediaDevices?.getUserMedia ||
    !window.MediaRecorder ||
    !window.AudioContext ||
    !window.OfflineAudioContext
  )
    throw Error("当前环境不支持录音，请在新版 Safari 或 Chrome 中打开。");
  const ctx = new AudioContext();
  let stream: MediaStream | undefined, recorder: MediaRecorder | undefined;
  let stopped = false,
    disposed = false,
    interrupted = false,
    interval: ReturnType<typeof setInterval>;
  const chunks: Blob[] = [];
  function stop(cut = false) {
    if (stopped) return;
    stopped = true;
    interrupted = cut;
    clearInterval(interval);
    document.removeEventListener("visibilitychange", visibility);
    window.removeEventListener("pagehide", cutOff);
    if (recorder?.state === "recording") recorder.stop();
    stream?.getTracks().forEach((t) => t.stop());
    void ctx.close().catch(() => {});
  }
  function cutOff() {
    stop(true);
  }
  function visibility() {
    if (document.hidden) cutOff();
  }
  try {
    void ctx.resume().catch(() => {});
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        noiseSuppression: true,
        echoCancellation: true,
        autoGainControl: true,
      },
    });
    if (document.hidden) throw Error("页面已切到后台，请回来后重新录音。");
    const mimeType = [
      "audio/webm;codecs=opus",
      "audio/mp4",
      "audio/ogg;codecs=opus",
      "audio/webm",
    ].find((x) => MediaRecorder.isTypeSupported(x));
    const source = ctx.createMediaStreamSource(stream),
      meter = ctx.createAnalyser();
    meter.fftSize = 1024;
    source.connect(meter);
    const data = new Uint8Array(meter.fftSize);
    const rec = (recorder = new MediaRecorder(
      stream,
      mimeType ? { mimeType } : undefined,
    ));
    rec.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    rec.onstop = () => {
      if (!stopped) cutOff();
      if (!disposed)
        onStop(
          chunks.length ? new Blob(chunks, { type: rec.mimeType }) : null,
          interrupted,
        );
    };
    rec.onerror = cutOff;
    stream.getAudioTracks().forEach((t) => {
      t.onended = cutOff;
      t.onmute = cutOff;
    });
    rec.start();
    const start = performance.now();
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pagehide", cutOff);
    interval = setInterval(() => {
      const ms = performance.now() - start;
      meter.getByteTimeDomainData(data);
      let sum = 0;
      for (const d of data) sum += (d - 128) ** 2;
      onLevel(Math.min(1, Math.sqrt(sum / data.length) / 26), ms);
      if (ms >= maxSeconds * 1000) stop();
    }, 65);
    return {
      stop: () => stop(),
      dispose: () => {
        disposed = true;
        stop();
      },
    };
  } catch (err) {
    stop();
    if (err instanceof DOMException)
      throw Error(
        err.name === "NotAllowedError"
          ? "请在浏览器的网站设置中允许麦克风，再点录音。"
          : "无法使用麦克风，请检查设备和录音权限。",
      );
    throw err;
  }
}
