import { useEffect, useState } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  manifestOptions,
  questionOptions,
  studyIndexOptions,
  queryClient,
} from "../../../../packages/query/client";
import type { Mode } from "../../../../packages/contracts/speaking";
import { date, type Game } from "../lib/course";
import { useStudy } from "../features/progress/use-study";
import { useInstall } from "./use-install";
export function useStudyPage() {
  const installState = useInstall();
  const [voiceMode, setVoiceMode] = useState<Mode>("interview");
  const { tab: page } = useSearch({ strict: false }) as { tab: number };
  const navigate = useNavigate();
  const [modal, pop] = useState(""),
    [game, setGame] = useState<Game | null>(null),
    [query, find] = useState(""),
    [filter, select] = useState("全部"),
    [shift, rotate] = useState(0);
  const [today, day] = useState("");
  const { data: manifest } = useQuery(manifestOptions);
  const cloud = useStudy(manifest, !!game);
  const { p, record, warn, ready } = cloud;
  function closeSettings() {
    cloud.dismiss();
    pop("");
  }
  useEffect(() => {
    if (ready && cloud.notice) pop("学习设置");
  }, [ready, cloud.notice]);
  useEffect(() => {
    day(date());
    const t = setInterval(() => day(date()), 30000);
    return () => clearInterval(t);
  }, []);
  const units = manifest?.units ?? [];
  const all = units.flatMap((u) => u.lessons.flatMap((l) => l.ids));
  const unit = units[p.unit] ?? units[0],
    d = p.days[today] || { xp: 0, n: 0, voice: 0 },
    xp = Object.values(p.days).reduce((s, x) => s + x.xp, 0);
  const cleared = (ids: string[]) => ids.every((i) => p.done.includes(i));
  const first = unit?.lessons.findIndex((l) => !cleared(l.ids)) ?? -1;
  const progress = unit?.lessons.filter((l) => cleared(l.ids)).length ?? 0;
  function goto(i: number, f = "全部") {
    void navigate({ to: "/", search: { tab: i } });
    find("");
    select(f);
    pop("");
    window.scrollTo(0, 0);
  }
  function launch(ids: string[], name: string, oral = false, loadIds = ids) {
    if (!ready || !manifest) return;
    if (!ids.length) return;
    window.speechSynthesis?.cancel();
    void queryClient.prefetchQuery(questionOptions(manifest.revision, loadIds));
    setGame({ ids, loadIds, revision: manifest.revision, name, oral });
    pop("");
    window.scrollTo(0, 0);
  }
  function begin(n: number) {
    const l = unit?.lessons[n];
    if (!l) return;
    const left = l.ids.filter((i) => !p.done.includes(i));
    launch(left.length ? left : l.ids, l.title, false, l.ids);
  }
  function mark(
    id: string,
    ok: boolean,
    oral: boolean,
    choice: number,
    ms: number,
    version: number,
    method?: "choice" | "multiple" | "self" | "voice",
    choices?: number[],
  ) {
    day(date());
    record({
      kind: "answer",
      id,
      ok,
      oral,
      choice,
      ms,
      version,
      method,
      choices,
    });
  }
  function save(id: string) {
    record({ kind: "save", id, on: !p.saved.includes(id) });
  }
  function change(i: number) {
    if (!ready) return;
    record({ kind: "unit", value: i });
    goto(0);
  }
  // Prefetch only a single lesson, after the initial page is usable. On launch
  // the detail request and lazy quiz bundle start in parallel. Slow/data-saver
  // connections skip speculative downloads.
  const activeLesson =
    game && unit
      ? unit.lessons.findIndex((l) => l.ids.some((id) => game.ids.includes(id)))
      : -1;
  const nextLesson = game
    ? activeLesson >= 0
      ? unit?.lessons[activeLesson + 1]
      : undefined
    : unit?.lessons[Math.max(0, first)];
  const prefetchIds = nextLesson?.ids.join(",") ?? "";
  useEffect(() => {
    if (!manifest) return;
    if (page !== 0 && page !== 4)
      void queryClient.prefetchQuery(studyIndexOptions(manifest.revision));
    const conn = (
      navigator as Navigator & {
        connection?: { saveData?: boolean; effectiveType?: string };
      }
    ).connection;
    if (
      !ready ||
      !prefetchIds ||
      (page !== 0 && !game) ||
      conn?.saveData ||
      /2g/.test(conn?.effectiveType ?? "")
    )
      return;
    const timer = setTimeout(() => {
      void queryClient.prefetchQuery(
        questionOptions(manifest.revision, prefetchIds.split(",")),
      );
    }, 1500);
    return () => clearTimeout(timer);
  }, [manifest, ready, page, prefetchIds, game]);
  const exit = () => {
    setGame(null);
    window.scrollTo(0, 0);
  };
  return {
    installState,
    voiceMode,
    setVoiceMode,
    page,
    modal,
    pop,
    game,
    query,
    find,
    filter,
    select,
    shift,
    rotate,
    manifest,
    cloud,
    p,
    record,
    warn,
    ready,
    closeSettings,
    units,
    all,
    unit,
    d,
    xp,
    cleared,
    first,
    progress,
    goto,
    launch,
    begin,
    mark,
    save,
    change,
    exit,
  };
}
export type StudyView = ReturnType<typeof useStudyPage>;
