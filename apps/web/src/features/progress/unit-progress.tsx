import { ProgressSkeleton } from "../../components/home-skeleton";
import type { StudyView } from "../../app/use-study-page";
export function UnitProgress({
  ready,
  units,
  change,
  cleared,
}: Pick<StudyView, "ready" | "units" | "change" | "cleared">) {
  return ready ? (
    <section className="panel">
      <h2>单元进度</h2>
      {units.map((u, i) => (
        <button key={i} className="row w-full mt-5" onClick={() => change(i)}>
          {u.name}
          <b>
            {ready ? u.lessons.filter((l) => cleared(l.ids)).length : "–"}/
            {u.lessons.length}
          </b>
        </button>
      ))}
    </section>
  ) : (
    <ProgressSkeleton />
  );
}
