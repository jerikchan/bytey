export const init = {
  done: [] as string[],
  wrong: [] as string[],
  saved: [] as string[],
  claimed: [] as number[],
  unit: 0,
  days: {} as Record<string, { xp: number; n: number; voice: number }>,
  goal: 50,
};
export type Progress = typeof init;
export function date(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join("-");
}
export function streak(p: Progress) {
  let i = p.days[date()] ? 0 : 1,
    n = 0;
  while (p.days[date(-i++)]) n++;
  return n;
}
export function toggle(a: string[], id: string, on = !a.includes(id)) {
  return [...a.filter((x) => x !== id), ...(on ? [id] : [])];
}
