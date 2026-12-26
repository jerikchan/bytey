import type { CSSProperties } from "react";
import "./home-skeleton.css";

function Block({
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

function StatsSkeleton() {
  return (
    <div className="stats sk-stats">
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i}>
          <Block width={22} height={22} className="sk-round" />
          <Block width={24} />
        </div>
      ))}
    </div>
  );
}

export function HomeSkeleton() {
  return (
    <div
      className="shell home-skeleton"
      aria-busy="true"
      data-testid="home-skeleton"
    >
      <span className="sk-status" role="status">
        正在加载学习路径
      </span>
      <aside aria-hidden="true">
        <div className="brand">
          <Block width={39} height={37} />
          Bytey <small>小字节</small>
        </div>
        <nav>
          {Array.from({ length: 5 }, (_, i) => (
            <button disabled tabIndex={-1} className="sk-nav-item" key={i}>
              <Block width={26} height={26} className="sk-round" />
              <Block width={76} className="wideLabel" />
              <Block width={24} height={10} className="miniLabel" />
            </button>
          ))}
        </nav>
        <div className="settings sk-settings">
          <Block width={24} height={24} />
          <Block width={72} className="wideLabel" />
        </div>
      </aside>
      <div className="mobile" aria-hidden="true">
        <span className="mobileHome">Bytey</span>
        <StatsSkeleton />
        <Block width={22} height={22} className="sk-round" />
      </div>
      <main className="center" aria-hidden="true">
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
              {i === 0 && (
                <Block width={104} height={35} className="sk-bubble" />
              )}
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
      </main>
      <div className="right" aria-hidden="true">
        <StatsSkeleton />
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
    </div>
  );
}
