import type { Progress } from "./progress";
export type Memory = {
  epoch?: number;
  at: number;
  due: number;
  streak: number;
  tries: number;
  hits: number;
};
export type Study = Progress & {
  review?: Record<string, Memory>;
  clocks?: Record<string, number>;
  voicePractice?: Record<
    string,
    { repeat: number; interview: number; at: number }
  >;
};
export type Action =
  | {
      kind: "answer";
      id: string;
      version: number;
      choice: number;
      ok: boolean;
      oral: boolean;
      method?: "choice" | "multiple" | "self" | "voice";
      choices?: number[];
      ms: number;
    }
  | {
      kind: "voice-practice";
      id: string;
      version: number;
      mode: "repeat" | "interview";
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
export function apply(p: Study, e: Change, epoch = 1): Study {
  const day = p.days[e.day] || { xp: 0, n: 0, voice: 0 };
  const key = e.kind === "save" ? "save:" + e.id : e.kind;
  const current = (p.clocks?.[key] || 0) <= e.at;
  if (e.kind === "voice-practice") {
    const old = p.voicePractice?.[e.id] ?? { repeat: 0, interview: 0, at: 0 };
    return {
      ...p,
      voicePractice: {
        ...p.voicePractice,
        [e.id]: {
          ...old,
          [e.mode]: old[e.mode] + 1,
          at: Math.max(old.at, e.at),
        },
      },
      days: { ...p.days, [e.day]: { ...day, voice: day.voice + 1 } },
    };
  }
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
        ...(latest ? { at: e.at, due, streak, epoch } : before!),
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

// A new grading epoch invalidates completion, never the journal or XP.
export function reconcile(
  p: Study,
  epochs: Record<string, number>,
  units: number,
) {
  const again = p.done.filter(
    (id) =>
      epochs[id] !== undefined && (p.review?.[id]?.epoch ?? 1) !== epochs[id],
  );
  const review = { ...p.review };
  for (const id in review)
    if (epochs[id] && (review[id].epoch ?? 1) !== epochs[id])
      review[id] = { ...review[id], epoch: epochs[id], due: 0, streak: 0 };
  return {
    ...p,
    review,
    unit: p.unit < units ? p.unit : 0,
    done: p.done.filter((id) => !!epochs[id] && !again.includes(id)),
    wrong: [...new Set([...p.wrong.filter((id) => !!epochs[id]), ...again])],
  };
}
