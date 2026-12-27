import { Volume2 } from "lucide-react";
import type { SpeakingQuestion } from "../../../../../../packages/contracts/speaking-question";
import { play } from "../../../lib/course";

export function VocabularyList({
  speaking,
  busy,
}: {
  speaking: SpeakingQuestion;
  busy: boolean;
}) {
  return (
    <ul className="speaking-vocabulary">
      {speaking.vocabulary.map((term, i) => {
        const detail = speaking.vocabularyDetails?.[i];
        if (!detail)
          return (
            <li key={term}>
              <button
                className="link"
                aria-label={"朗读词汇 " + term}
                disabled={busy}
                onClick={() => play(term)}
                lang="en"
              >
                <Volume2 size={16} aria-hidden="true" />
                {term}
              </button>
            </li>
          );
        return (
          <li className="vocab-entry" key={term}>
            <div className="vocab-head">
              <div>
                <b lang="en">{term}</b>
                <span className="vocab-ipa" lang="en">
                  {detail.ipa}
                </span>
              </div>
              <button
                className="vocab-audio"
                aria-label={"朗读词汇 " + term}
                disabled={busy}
                onClick={() => play(detail.speech ?? term, 0.85)}
              >
                <Volume2 size={19} aria-hidden="true" />
              </button>
            </div>
            <p className="vocab-meaning">{detail.meaning}</p>
            <div className="vocab-example">
              <div>
                <p lang="en">{detail.example}</p>
                <p className="vocab-translation">{detail.exampleZh}</p>
              </div>
              <button
                className="vocab-audio"
                aria-label={"朗读例句 " + term}
                disabled={busy}
                onClick={() => play(detail.example)}
              >
                <Volume2 size={17} aria-hidden="true" />
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
