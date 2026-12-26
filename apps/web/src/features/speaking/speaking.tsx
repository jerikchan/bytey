import { useState } from "react";
import { VoiceTabs } from "./voice-tabs";
import { Studio } from "./studio";
import type { Props } from "./types";
export function Speaking(props: Props) {
  const [mode, choose] = useState(props.initial),
    [busy, block] = useState(false);
  return (
    <section className="voice-panel">
      <VoiceTabs mode={mode} choose={choose} disabled={busy} />
      <Studio
        {...props}
        mode={mode}
        key={mode}
        onBusy={(v) => {
          props.onBusy(v);
          block(v);
        }}
      />
    </section>
  );
}
