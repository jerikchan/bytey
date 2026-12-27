import { Studio } from "./studio";
import type { Props } from "./types";
export function Speaking(props: Props) {
  return (
    <section className="voice-panel">
      <Studio {...props} mode={props.initial} />
    </section>
  );
}
