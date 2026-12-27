import { useState, useRef, useEffect } from "react";
import type { Entry } from "../../../../../packages/contracts/contracts";
import { questionType } from "../../../../../packages/contracts/question";
import { shuffled, type Game } from "../../lib/course";
type Method = "choice" | "self" | "voice";
export type Mark = (
  id: string,
  ok: boolean,
  oral: boolean,
  choice: number,
  ms: number,
  version: number,
  method?: Method,
) => void;
export function useQuiz(
  game: Game,
  entries: Record<string, Entry>,
  mark: Mark,
) {
  const [speaking, setSpeaking] = useState(false),
    [at, setAt] = useState(0),
    [choice, choose] = useState(""),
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
    type = q ? questionType(q) : "technical-qa";
  const oral = game.oral || type === "speaking";
  const objective = !oral && !!q?.options?.length;
  const correct = q?.options?.[0] === choice;
  const fb = useRef<HTMLDivElement>(null);
  useEffect(() => () => window.speechSynthesis?.cancel(), []);
  function show() {
    if (!q || seen || speaking || (objective && !choice)) return;
    if (objective && !recorded.current) {
      recorded.current = true;
      mark(
        id,
        correct,
        false,
        q.options!.indexOf(choice),
        elapsed(),
        entry.version,
        "choice",
      );
    }
    reveal(true);
    setTimeout(
      () => fb.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
      40,
    );
  }
  function next(ok: boolean) {
    if (!q || !seen || speaking) return;
    if (!objective && !recorded.current) {
      recorded.current = true;
      mark(id, ok, oral, -1, elapsed(), entry.version, oral ? "voice" : "self");
    }
    if (!ok) miss((prev) => [...prev, id]);
    window.speechSynthesis?.cancel();
    began.current = Date.now();
    recorded.current = false;
    setAt(at + 1);
    reveal(false);
    setCn(false);
    choose("");
    setDraft("");
    setOpts(shuffled(entries[round[at + 1]]?.q.options || []));
    window.scrollTo(0, 0);
  }
  function retry() {
    if (!errors.length) return;
    began.current = Date.now();
    recorded.current = false;
    setRound(errors);
    miss([]);
    setAt(0);
    reveal(false);
    choose("");
    setDraft("");
    setOpts(shuffled(entries[errors[0]].q.options || []));
    window.scrollTo(0, 0);
  }
  return {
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
    oral,
    objective,
    correct,
    fb,
    show,
    next,
    retry,
  };
}
