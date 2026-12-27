import { Headphones, RefreshCw, Volume2 } from "lucide-react";
import { repeatReference } from "../../../../../packages/contracts/speaking-question";
import { play } from "../../lib/course";
import { Region, SnapshotGate } from "../../components/region";
import { PhraseSkeleton } from "../../components/home-skeleton";
import type { StudyView } from "../../app/use-study-page";
export function PhraseWidget({
  manifest,
  model,
  shift,
  rotate,
}: Pick<StudyView, "manifest" | "model" | "shift" | "rotate">) {
  return (
    <Region
      key={String(manifest?.revision) + ":" + shift}
      fallback={<PhraseSkeleton />}
    >
      <SnapshotGate>
        {manifest && model && (
          <Phrase
            phrase={
              model.entries[manifest.phrases[shift % manifest.phrases.length]].q
            }
            rotate={() => rotate(shift + 1)}
          />
        )}
      </SnapshotGate>
    </Region>
  );
}
function Phrase({
  phrase,
  rotate,
}: {
  phrase: import("../../lib/course").Card;
  rotate: () => void;
}) {
  return (
    <section className="panel phrase">
      <div className="row">
        <h2>
          <Headphones size={21} /> 面试英语
        </h2>
        <button
          aria-label="换一句"
          onClick={() => {
            window.speechSynthesis?.cancel();
            rotate();
          }}
        >
          <RefreshCw size={18} />
        </button>
      </div>
      <p>{repeatReference(phrase)}</p>
      <div className="row">
        <span>{phrase.title}</span>
        <button
          aria-label="朗读例句"
          onClick={() => play(repeatReference(phrase))}
        >
          <Volume2 size={22} />
        </button>
      </div>
    </section>
  );
}
