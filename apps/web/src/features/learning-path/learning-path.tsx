import { ChevronRight } from "lucide-react";
import type { StudyView } from "../../app/use-study-page";
import { CourseHeader } from "./course-header";
import { UnitBanner } from "./unit-banner";
import { LessonMap } from "./lesson-map";
type Props = Pick<
  StudyView,
  | "manifest"
  | "unit"
  | "units"
  | "p"
  | "cloud"
  | "ready"
  | "pop"
  | "progress"
  | "cleared"
  | "first"
  | "begin"
  | "change"
  | "goto"
>;
export function LearningPath(props: Props) {
  const { ready, p, units, change, goto } = props;
  return (
    <>
      <CourseHeader {...props} />
      <button className="karat-entry" onClick={() => goto(1, "Karat 专项")}>
        <div>
          <b>Karat 专项训练</b>
          <span>按面试重点直接练习</span>
        </div>
        <ChevronRight size={20} />
      </button>
      <UnitBanner {...props} />
      <LessonMap {...props} />{" "}
      <button
        disabled={!ready}
        className="nextUnit"
        onClick={() =>
          p.unit < units.length - 1 ? change(p.unit + 1) : goto(4)
        }
      >
        {p.unit < units.length - 1
          ? "下一单元 · " + units[p.unit + 1].name
          : "查看学习成就"}
        <ChevronRight />
      </button>
    </>
  );
}
