import { useState, useRef, useEffect } from "react";
import type { Entry } from "../../../../../packages/contracts/contracts";
import {
  taskType,
  answerMode,
  correctIndexes,
  sameSelection,
} from "../../../../../packages/contracts/question";
import { shuffled, type Game } from "../../lib/course";
type Method = "choice" | "multiple" | "self" | "voice";
export type Mark = (
  id: string,
  ok: boolean,
  oral: boolean,
  choice: number,
  ms: number,
  version: number,
  method?: Method,
  choices?: number[],
) => void;
export function useQuiz(
  game: Game,
  entries: Record<string, Entry>,
  mark: Mark,
  practice: (
    id: string,
    version: number,
    mode: "repeat" | "interview",
    ms: number,
  ) => void,
) {
  const [speaking, setSpeaking] = useState(false),
    [at, setAt] = useState(0),
    [choice, chooseSingle] = useState(""),
    [selected, setSelected] = useState<string[]>([]),
    [seen, reveal] = useState(false),
    [cn, setCn] = useState(false),
    [errors, miss] = useState<string[]>([]),
    [round, setRound] = useState(game.ids),
    [draft, setDraft] = useState("");
  const [opts, setOpts] = useState(() =>
    shuffled(entries[game.ids[0]].q.options || []),
  );
  const began = useRef(Date.now()),
    recorded = useRef(false);
  const elapsed = () =>
    Math.max(0, Math.min(86400000, Date.now() - began.current));
  const id = round[at],
    entry = entries[id],
    q = entry?.q,
    type = q ? taskType(q) : "knowledge";
  const mode = q ? answerMode(q) : "text";
  const oral = game.oral || mode === "voice";
  const repeat = oral && game.voiceMode === "repeat";
  const practiceOnly = oral && (repeat || mode !== "voice");
  const multiple = !oral && mode === "multiple";
  const objective = !oral && (mode === "single" || multiple);
  const chosen = multiple ? selected : choice ? [choice] : [];
  const indices = chosen.map((o) => q?.options?.indexOf(o) ?? -1);
  const correct = !!q && sameSelection(indices, correctIndexes(q));
  const correctOptions = q ? correctIndexes(q).map((i) => q.options![i]) : [];
  const choose = (value: string) =>
    multiple
      ? setSelected((prev) =>
          prev.includes(value)
            ? prev.filter((x) => x !== value)
            : [...prev, value],
        )
      : chooseSingle(value);
  const clearChoice = () => {
    chooseSingle("");
    setSelected([]);
  };
  const fb = useRef<HTMLDivElement>(null);
  useEffect(() => () => window.speechSynthesis?.cancel(), []);
  function show() {
    if (!q || seen || speaking || (objective && !chosen.length)) return;
    if (objective && !recorded.current) {
      recorded.current = true;
      mark(
        id,
        correct,
        false,
        multiple ? -1 : indices[0],
        elapsed(),
        entry.version,
        multiple ? "multiple" : "choice",
        multiple ? indices : undefined,
      );
    }
    reveal(true);
    setTimeout(
      () => fb.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
      40,
    );
  }
  function next(ok: boolean) {
    if (!q || (!seen && !repeat) || speaking) return;
    if (!objective && !recorded.current) {
      recorded.current = true;
      if (practiceOnly)
        practice(id, entry.version, repeat ? "repeat" : "interview", elapsed());
      else
        mark(
          id,
          ok,
          oral,
          -1,
          elapsed(),
          entry.version,
          oral ? "voice" : "self",
        );
    }
    if (!ok && !practiceOnly) miss((prev) => [...prev, id]);
    window.speechSynthesis?.cancel();
    began.current = Date.now();
    recorded.current = false;
    setAt(at + 1);
    reveal(false);
    setCn(false);
    clearChoice();
    setDraft("");
    setOpts(shuffled(entries[round[at + 1]]?.q.options || []));
    window.scrollTo(0, 0);
  }
  function queueRelated(related: string) {
    if (entries[related] && !game.manifest.archived?.includes(related))
      setRound((prev) =>
        prev.includes(related)
          ? prev
          : [...prev.slice(0, at + 1), related, ...prev.slice(at + 1)],
      );
  }
  function retry() {
    if (!errors.length) return;
    began.current = Date.now();
    recorded.current = false;
    setRound(errors);
    miss([]);
    setAt(0);
    reveal(false);
    clearChoice();
    setDraft("");
    setOpts(shuffled(entries[errors[0]].q.options || []));
    window.scrollTo(0, 0);
  }
  return {
    repeat,
    practiceOnly,
    queueRelated,
    speaking,
    setSpeaking,
    at,
    choice,
    choose,
    seen,
    cn,
    setCn,
    errors,
    round,
    draft,
    setDraft,
    opts,
    id,
    entry,
    q,
    type,
    mode,
    multiple,
    chosen,
    correctOptions,
    oral,
    objective,
    correct,
    fb,
    show,
    next,
    retry,
  };
}
