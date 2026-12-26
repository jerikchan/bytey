import type { CSSProperties } from "react";
import "./home-skeleton.css";

export function Block({
  width,
  height = 14,
  className = "",
}: {
  width: CSSProperties["width"];
  height?: CSSProperties["height"];
  className?: string;
}) {
  return <span className={"sk-block " + className} style={{ width, height }} />;
}

export function StatsSkeleton() {
  return (
    <div
      className="stats sk-stats"
      aria-busy="true"
      aria-label="正在加载学习统计"
    >
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i}>
          <Block width={22} height={22} className="sk-round" />
          <Block width={24} />
        </div>
      ))}
    </div>
  );
}

export function PathSkeleton() {
  return (
    <div
      className="home-skeleton"
      data-testid="home-skeleton"
      aria-busy="true"
      role="status"
      aria-label="正在加载学习路径"
    >
      <div className="row courseTop">
        <div className="sk-inline">
          <Block width={29} height={25} />
          <Block width={116} height={17} />
        </div>
        <Block width={72} />
      </div>
      <div className="sync-strip sk-sync">
        <Block width={18} height={18} className="sk-round" />
        <Block width="44%" height={12} />
        <Block width={64} height={12} className="sk-end" />
      </div>
      <section className="banner sk-banner">
        <div className="sk-stack sk-unit-copy">
          <Block width="60%" height={13} />
          <Block width="100%" height={23} />
        </div>
        <Block width={76} height={38} />
      </section>
      <div className="map sk-map">
        <div className="path">
          {Array.from({ length: 38 }, (_, i) => {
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
          })}
        </div>
        {Array.from({ length: 6 }, (_, i) => (
          <div
            key={i}
            className={"node sk-node sk-node-" + i}
            style={{
              top: 125 + i * 111,
              left: 50 - 17 * Math.sin((i * Math.PI) / 3) + "%",
            }}
          >
            <Block
              width={i === 3 ? 74 : 78}
              height={i === 3 ? 57 : 65}
              className={"sk-coin " + (i === 3 ? "sk-chest" : "")}
            />
            {i === 0 && <Block width={104} height={35} className="sk-bubble" />}
            {i !== 3 && (
              <span className="nodeName">
                <Block width="100%" height={12} />
              </span>
            )}
          </div>
        ))}
        <span className="sk-mascot sk-block" />
      </div>
      <Block width="100%" height={54} />
    </div>
  );
}
export function ProgressSkeleton() {
  return (
    <div
      className="home-skeleton sk-panels"
      aria-busy="true"
      role="status"
      aria-label="正在加载学习进度"
    >
      <section className="panel">
        <div className="row">
          <Block width={100} height={20} />
          <Block width={58} />
        </div>
        {Array.from({ length: 3 }, (_, i) => (
          <div className="quest" key={i}>
            <Block width={32} height={32} className="sk-round" />
            <div className="sk-stack sk-grow">
              <div className="row">
                <Block width="60%" />
                <Block width={28} height={12} />
              </div>
              <Block width="100%" height={11} />
            </div>
          </div>
        ))}
      </section>
      <section className="panel sk-week">
        <div className="row">
          <Block width={100} height={20} />
          <Block width={22} height={22} />
        </div>
        <div className="row">
          {Array.from({ length: 7 }, (_, i) => (
            <div className="sk-stack" key={i}>
              <Block width={12} height={10} />
              <Block width={24} height={24} className="sk-round" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
export function PhraseSkeleton() {
  return (
    <div
      className="home-skeleton"
      aria-busy="true"
      aria-label="正在加载面试英语"
    >
      <section className="panel sk-stack">
        <div className="row">
          <Block width={110} height={20} />
          <Block width={22} height={22} />
        </div>
        <Block width="100%" />
        <Block width="85%" />
        <Block width="57%" />
      </section>
    </div>
  );
}
export function ListSkeleton() {
  return (
    <div
      className="home-skeleton sk-stack"
      aria-busy="true"
      role="status"
      aria-label="正在加载题目列表"
    >
      <Block width="40%" height={28} />
      <Block width="100%" height={44} />
      {Array.from({ length: 6 }, (_, i) => (
        <div className="panel sk-stack" key={i}>
          <Block width="22%" />
          <Block width="80%" height={20} />
        </div>
      ))}
    </div>
  );
}
export function QuizSkeleton({ exit }: { exit: () => void }) {
  return (
    <main className="quiz" aria-busy="true" data-testid="quiz-skeleton">
      <header className="row gap-5">
        <button aria-label="退出练习" onClick={exit}>
          ×
        </button>
        <Block width="65%" />
      </header>
      <div
        className="sk-stack mt-6"
        role="status"
        aria-label="正在加载当前关卡"
      >
        <Block width="35%" />
        <Block width="100%" height={32} />
        <Block width="75%" height={24} />
        {Array.from({ length: 4 }, (_, i) => (
          <Block key={i} width="100%" height={60} />
        ))}
      </div>
    </main>
  );
}
