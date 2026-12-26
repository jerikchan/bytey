import {
  Star,
  BookOpen,
  CodeXml,
  Dumbbell,
  Trophy,
  Sparkles,
  Check,
} from "lucide-react";
import {
  queryClient,
  questionOptions,
} from "../../../../../packages/query/client";
import type { StudyView } from "../../app/use-study-page";
const nodeIcons = [Star, BookOpen, CodeXml, Dumbbell, Trophy];
const panda = "/panda.webp";
export function LessonMap({
  unit,
  manifest,
  p,
  pop,
  ready,
  cleared,
  first,
  begin,
}: Pick<
  StudyView,
  "unit" | "manifest" | "p" | "pop" | "ready" | "cleared" | "first" | "begin"
>) {
  if (!manifest || !unit) return null;
  return (
    <div className="map" style={{ height: 223 + 111 * unit.lessons.length }}>
      <div className="path">
        {Array.from(
          { length: Math.floor(unit.lessons.length * 7.8) - 1 },
          (_, i) => {
            const t = (i + 1) / 7.8;
            return (
              <i
                key={i}
                style={{
                  top: 125 + t * 111,
                  left: 50 - 17 * Math.sin((t * Math.PI) / 3) + "%",
                }}
              />
            );
          },
        )}
      </div>
      <img src={panda} alt="Bytey，一只喜欢编程的小熊猫" className="panda" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <span className={"grass g" + i} key={i}>
          <i />
          <i />
          <i />
        </span>
      ))}
      {unit.lessons
        .map((_, i) => i)
        .toSpliced(3, 0, -1)
        .map((n, i) => {
          const xy = {
            left: 50 - 17 * Math.sin((i * Math.PI) / 3) + "%",
            top: 125 + i * 111,
          };
          if (n < 0)
            return (
              <button
                key="gift"
                style={xy}
                disabled={!ready}
                aria-label="奖励宝箱"
                className={
                  "chest " + (p.claimed.includes(p.unit) ? "claimed" : "")
                }
                onClick={() => pop("奖励宝箱")}
              >
                <span />
                <b />
                <i />
                <Sparkles />
              </button>
            );
          const I = nodeIcons[n % nodeIcons.length],
            done = ready && cleared(unit.lessons[n].ids),
            current = ready && n === first;
          return (
            <button
              key={i}
              disabled={!ready}
              aria-label={unit.lessons[n].title}
              onPointerEnter={() => {
                if (current || done)
                  void queryClient.prefetchQuery(
                    questionOptions(manifest.revision, unit.lessons[n].ids),
                  );
              }}
              onFocus={() => {
                if (current || done)
                  void queryClient.prefetchQuery(
                    questionOptions(manifest.revision, unit.lessons[n].ids),
                  );
              }}
              style={xy}
              className={"node " + (current ? "current" : done ? "done" : "")}
              onClick={() =>
                current || done ? begin(n) : pop("关卡 " + (n + 1))
              }
            >
              <span className="coin">
                {done ? (
                  <Check size={36} strokeWidth={4} />
                ) : (
                  <I
                    size={35}
                    strokeWidth={n === 2 ? 3.5 : 2.6}
                    fill={n === 0 || n === 4 ? "currentColor" : "none"}
                  />
                )}
              </span>
              {current && n === 0 ? (
                <b className="bubble">
                  {unit.lessons[n].ids.some((id) => p.done.includes(id))
                    ? "继续学习"
                    : "开始学习"}
                </b>
              ) : null}
              <span className="nodeName">
                {current && n > 0 && <strong>开始学习</strong>}
                {unit.lessons[n].title}
              </span>
            </button>
          );
        })}
    </div>
  );
}
