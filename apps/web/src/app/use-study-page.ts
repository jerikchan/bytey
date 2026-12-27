import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { snapshotOptions } from "../../../../packages/query/snapshot";
import { studyModel } from "../../../../packages/contracts/study-read";
import type { Mode } from "../../../../packages/contracts/speaking";
import { date, type Game } from "../lib/course";
import { useStudy } from "../features/progress/use-study";
import { initialSocialFailure } from "../../../../packages/query/auth";
import {
  defaultQuestionFilters,
  type QuestionFilters,
} from "../features/question-bank/question-filters";
import { useInstall } from "./use-install";
export function useStudyPage() {
  const [karatGroup, setKaratGroup] = useState<
    import("../../../../packages/contracts/karat").KaratGroup | "focus" | "mock"
  >("focus");
  const [oralCategory, setOralCategory] = useState<
    | import("../../../../packages/contracts/speaking-question").SpeakingCategory
    | ""
  >("");
  const [oralTopic, setOralTopic] = useState("");
  const [voiceMode, setVoiceMode] = useState<Mode>("interview");
  const { tab: page } = useSearch({ strict: false }) as { tab: number };
  const navigate = useNavigate();
  const [modal, pop] = useState(initialSocialFailure ? "学习设置" : ""),
    [game, setGame] = useState<Game | null>(null),
    [query, find] = useState(""),
    [filter, select] = useState("全部"),
    [shift, rotate] = useState(0);
  const [bankFilters, setBankFilters] = useState<QuestionFilters>(
    defaultQuestionFilters,
  );
  const [today, day] = useState("");
  const { data: snapshot } = useQuery(snapshotOptions);
  const model = useMemo(
    () => (snapshot ? studyModel(snapshot) : undefined),
    [snapshot],
  );
  const manifest = game?.manifest ?? model?.manifest;
  const cloud = useStudy(manifest, !!game);
  const { p, record, warn, ready } = cloud;
  const installState = useInstall(
    !game && !modal && !cloud.reloadBlocked,
    cloud.canReload,
  );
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
    if (i === 1) setBankFilters(defaultQuestionFilters);
    if (i === 3) {
      setOralCategory("");
      setOralTopic("");
    }
    select(f);
    pop("");
    window.scrollTo(0, 0);
  }
  function launch(
    ids: string[],
    name: string,
    oral = false,
    mode: Mode = "interview",
  ) {
    if (!ready || !manifest || !model) return;
    if (!ids.length || ids.some((id) => !model.entries[id])) return;
    window.speechSynthesis?.cancel();
    setGame({
      ids,
      entries: model.entries,
      manifest,
      revision: manifest.revision,
      name,
      oral,
      voiceMode: mode,
    });
    pop("");
    window.scrollTo(0, 0);
  }
  function begin(n: number) {
    const l = unit?.lessons[n];
    if (!l) return;
    const left = l.ids.filter((i) => !p.done.includes(i));
    launch(left.length ? left : l.ids, l.title);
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
  const exit = () => {
    setGame(null);
    window.scrollTo(0, 0);
  };
  return {
    installState,
    karatGroup,
    setKaratGroup,
    oralCategory,
    setOralCategory,
    oralTopic,
    setOralTopic,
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
    bankFilters,
    setBankFilters,
    shift,
    rotate,
    manifest,
    model,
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
