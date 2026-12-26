import { BookOpen } from "lucide-react";
import type { StudyView } from "../../app/use-study-page";
export function UnitBanner({
  p,
  unit,
  ready,
  progress,
  pop,
}: Pick<StudyView, "p" | "unit" | "ready" | "progress" | "pop">) {
  return (
    <section className="banner">
      <div className="hills">
        <i />
        <i />
        <i />
        <i />
      </div>
      <div className="sun" />
      <div className="cloud" />
      <div className="trees">
        <i />
        <i />
        <i />
      </div>
      <div className="relative">
        <b>
          第 {p.unit + 1} 单元　·　{ready ? progress : "–"} /{" "}
          {unit.lessons.length} 关
        </b>
        <h1>{unit.name}</h1>
      </div>
      <button onClick={() => pop("单元指南")}>
        <BookOpen size={21} strokeWidth={2.6} />
        指南
      </button>
    </section>
  );
}
