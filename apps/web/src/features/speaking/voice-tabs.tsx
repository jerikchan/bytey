import { Mic, AudioLines } from "lucide-react";
import type { Mode } from "../../../../../packages/contracts/speaking";
export function VoiceTabs({
  mode,
  choose,
  disabled,
}: {
  mode: Mode;
  choose: (m: Mode) => void;
  disabled?: boolean;
}) {
  return (
    <div className="voice-tabs">
      {(["interview", "repeat"] as Mode[]).map((m) => (
        <button
          key={m}
          disabled={disabled}
          aria-pressed={m === mode}
          onClick={() => choose(m)}
        >
          {m === "interview" ? <Mic size={17} /> : <AudioLines size={17} />}
          {m === "interview" ? "面试回答" : "听句跟读"}
        </button>
      ))}
    </div>
  );
}
