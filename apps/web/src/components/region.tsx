import { Component, Suspense, type ReactNode } from "react";
import {
  QueryErrorResetBoundary,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { snapshotOptions } from "../../../../packages/query/snapshot";

// Each region gets its own query error reset boundary, so one failed request
// never hides the navigation or another already available region.
class LocalError extends Component<
  { children: ReactNode; reset: () => void; exit?: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <section className="region-error" role="alert">
        <p>暂时无法加载，请检查网络。</p>
        <button
          className="link"
          onClick={() => {
            this.props.reset();
            this.setState({ failed: false });
          }}
        >
          重试
        </button>
        <button className="link" onClick={() => location.reload()}>
          刷新页面
        </button>
        {this.props.exit && (
          <button className="link" onClick={this.props.exit}>
            退出练习
          </button>
        )}
      </section>
    );
  }
}
export function Region({
  children,
  fallback,
  exit,
}: {
  children: ReactNode;
  fallback: ReactNode;
  exit?: () => void;
}) {
  return (
    <QueryErrorResetBoundary>
      {({ reset }) => (
        <LocalError reset={reset} exit={exit}>
          <Suspense fallback={fallback}>{children}</Suspense>
        </LocalError>
      )}
    </QueryErrorResetBoundary>
  );
}
export function SnapshotGate({ children }: { children: ReactNode }) {
  useSuspenseQuery(snapshotOptions);
  return children;
}
