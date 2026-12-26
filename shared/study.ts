import type { Progress } from "../app/course";
export type Memory = {
  at: number;
  due: number;
  streak: number;
  tries: number;
  hits: number;
};
export type Study = Progress & {
  review?: Record<string, Memory>;
  clocks?: Record<string, number>;
};
export type Action =
  | {
      kind: "answer";
      id: string;
      version: number;
      choice: number;
      ok: boolean;
      oral: boolean;
      ms: number;
    }
  | { kind: "save"; id: string; on: boolean }
  | { kind: "unit"; value: number }
  | { kind: "bonus"; value: number }
  | { kind: "goal"; value: number };
export type Change = Action & { key: string; at: number; day: string };
function include<T>(a: T[], v: T, on: boolean) {
  return on ? [...a.filter((x) => x !== v), v] : a.filter((x) => x !== v);
}
export function apply(p: Study, e: Change): Study {
  const day = p.days[e.day] || { xp: 0, n: 0, voice: 0 };
  const key = e.kind === "save" ? "save:" + e.id : e.kind;
  const current = (p.clocks?.[key] || 0) <= e.at;
  if (e.kind === "answer") {
    const before = p.review?.[e.id];
    const latest = !before || before.at <= e.at;
    const streak = e.ok ? (before?.streak || 0) + 1 : 0;
    const due =
      e.at +
      (streak ? [1, 3, 7, 14, 30][Math.min(4, streak - 1)] * 86400000 : 600000);
    const review = {
      ...p.review,
      [e.id]: {
        ...(latest ? { at: e.at, due, streak } : before!),
        tries: (before?.tries || 0) + 1,
        hits: (before?.hits || 0) + Number(e.ok),
      },
    };
    return {
      ...p,
      review,
      done: latest ? include(p.done, e.id, e.ok) : p.done,
      wrong: latest ? include(p.wrong, e.id, !e.ok) : p.wrong,
      days: {
        ...p.days,
        [e.day]: {
          n: day.n + 1,
          xp: day.xp + (e.ok ? 10 : 0),
          voice: day.voice + Number(e.oral),
        },
      },
    };
  }
  if (e.kind === "bonus")
    return p.claimed.includes(e.value)
      ? p
      : {
          ...p,
          claimed: [...p.claimed, e.value],
          days: { ...p.days, [e.day]: { ...day, xp: day.xp + 20 } },
        };
  if (!current) return p;
  const clocks = { ...p.clocks, [key]: e.at };
  if (e.kind === "save")
    return { ...p, clocks, saved: include(p.saved, e.id, e.on) };
  return { ...p, clocks, [e.kind]: e.value };
}
