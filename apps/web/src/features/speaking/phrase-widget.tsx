import { Headphones, RefreshCw, Volume2 } from "lucide-react";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  queryClient,
  questionOptions,
} from "../../../../../packages/query/client";
import { repeatReference } from "../../../../../packages/contracts/speaking-question";
import { play } from "../../lib/course";
import { Region, ManifestGate } from "../../components/region";
import { PhraseSkeleton } from "../../components/home-skeleton";
import type { StudyView } from "../../app/use-study-page";
export function PhraseWidget({
  manifest,
  shift,
  rotate,
}: Pick<StudyView, "manifest" | "shift" | "rotate">) {
  return (
    <Region
      key={String(manifest?.revision) + ":" + shift}
      fallback={<PhraseSkeleton />}
    >
      <ManifestGate>
        {manifest && (
          <Phrase
            revision={manifest.revision}
            id={manifest.phrases[shift % manifest.phrases.length]}
            rotate={() => rotate(shift + 1)}
          />
        )}
      </ManifestGate>
    </Region>
  );
}
function Phrase({
  revision,
  id,
  rotate,
}: {
  revision: number;
  id: string;
  rotate: () => void;
}) {
  const { data } = useSuspenseQuery(questionOptions(revision, [id]));
  const phrase = data[id].q;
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
