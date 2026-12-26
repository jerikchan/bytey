import type { Entry } from "../../packages/contracts/contracts";
import type { Library } from "../../packages/contracts/bank";
export * from "../../packages/contracts/progress";
export type Card = Entry["q"];
export let cards: Record<string, Card> = {},
  versions: Record<string, number> = {},
  epochs: Record<string, number> = {};
export let units: Library["units"] = [],
  priority: string[] = [],
  all: string[] = [],
  phrases: string[] = [],
  revision = 0;
export function install(lib: Library) {
  if (lib.revision <= revision) return;
  revision = lib.revision;
  units = lib.units;
  priority = lib.priority;
  phrases = lib.phrases;
  all = units.flatMap((u) => u.lessons.flatMap((l) => l.ids));
  cards = Object.fromEntries(lib.items.map((e) => [e.q.id, e.q]));
  versions = Object.fromEntries(lib.items.map((e) => [e.q.id, e.version]));
  epochs = Object.fromEntries(lib.items.map((e) => [e.q.id, e.epoch ?? 1]));
}
export const sources: Record<string, string> = {
  A: "候选人回忆 · 示例重建",
  B: "公开题库 · 题意转述",
  C: "改编练习",
  D: "模拟练习",
};
