import type { SpeakingCategory, SpeakingPoint } from "./speaking-question";
export type Mode = "repeat" | "interview";
export type Report = {
  scores: {
    technical: number;
    clarity: number;
    grammar: number;
    structure: number;
    fluency: number;
  };
  overall: number;
  rubric?: { category: SpeakingCategory; points: SpeakingPoint[] };
  strength: string;
  missing: string[];
  better: string;
  follow: string;
  corrections: { original: string; improved: string; reason: string }[];
  vocabulary: string[];
};
export type Attempt = {
  take: string;
  qid: string;
  version: number;
  mode: Mode;
  created: number;
  ms: number;
  pauses: number;
  original: string;
  transcript: string | null;
  report: Report | null;
};
export type History = {
  items: Attempt[];
  left: number;
  max: number;
  available: boolean;
};
export const maxSeconds = 120;
export const words = (s: string) =>
  s.replace(/[’]/g, "'").match(/[\p{L}\p{N}]+(?:'[\p{L}]+)*/gu) ?? [];
export function stats(text: string, ms: number) {
  const list = words(text);
  return {
    count: list.length,
    wpm: Math.round((list.length * 60000) / Math.max(1, ms)),
    fillers: list.filter((w) => /^(uh+|um+|erm+|hmm+)$/i.test(w)).length,
  };
}
type Pair = {
  expected: string;
  heard: string;
  kind: "hit" | "skip" | "change" | "extra";
};
// Word-level Levenshtein alignment. No phoneme or accent claims.
export function align(ref: string, text: string) {
  const a = words(ref),
    b = words(text);
  const norm = (w: string) => w.toLowerCase().replaceAll("'", "");
  const x = a.map(norm),
    y = b.map(norm);
  const dp = Array.from({ length: a.length + 1 }, (_, i) => {
    const row = new Uint16Array(b.length + 1);
    row[0] = i;
    return row;
  });
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + Number(x[i - 1] !== y[j - 1]),
      );
    }
  let i = a.length,
    j = b.length;
  const pairs: Pair[] = [];
  const errors = dp[i][j];
  while (i || j) {
    const same = i && j && x[i - 1] === y[j - 1];
    if (i && j && dp[i][j] === dp[i - 1][j - 1] + Number(!same))
      pairs.push({
        expected: a[--i],
        heard: b[--j],
        kind: same ? "hit" : "change",
      });
    else if (i && dp[i][j] === dp[i - 1][j] + 1)
      pairs.push({ expected: a[--i], heard: "", kind: "skip" });
    else pairs.push({ expected: "", heard: b[--j], kind: "extra" });
  }
  return {
    pairs: pairs.reverse(),
    score: Math.max(0, Math.round(100 * (1 - errors / Math.max(1, a.length)))),
  };
}
