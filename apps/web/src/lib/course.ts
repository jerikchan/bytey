import type { StudyManifest } from "../../../../packages/contracts/study-read";
import type { Entry } from "../../../../packages/contracts/contracts";
export * from "../../../../packages/contracts/progress";
export type Card = Entry["q"];
export type Game = {
  ids: string[];
  entries: Record<string, Entry>;
  manifest: StudyManifest;
  revision: number;
  name: string;
  oral: boolean;
  voiceMode?: import("../../../../packages/contracts/speaking").Mode;
};
export const sources: Record<string, string> = {
  A: "候选人回忆 · 示例重建",
  B: "公开题库 · 题意转述",
  C: "改编练习",
  D: "模拟练习",
};
export function shuffled<T>(a: T[]) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}
export function play(s: string, rate = 0.91) {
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
