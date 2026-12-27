import { useState, useRef, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  activateSnapshot,
  nextSnapshot,
  recentlyVerifiedSnapshot,
  snapshotOptions,
} from "../../../../../packages/query/snapshot";
import { eraseUserClips } from "../speaking/recorder";
import { init, date } from "../../lib/course";
import type { StudyManifest } from "../../../../../packages/contracts/study-read";
import {
  api,
  rpc,
  queryClient,
  sessionOptions,
  authRequest,
  catalogOptions,
} from "../../../../../packages/query/client";
import {
  apply,
  reconcile,
  type Study,
  type Change,
  type Action,
} from "../../../../../packages/contracts/study";
const guestKey = "bytey-3-guest";
function guest(manifest: StudyManifest): Study {
  try {
    return reconcile(
      { ...init, ...JSON.parse(localStorage.getItem(guestKey) || "{}") },
      manifest.epochs,
      manifest.units.length,
    );
  } catch {
    return init;
  }
}
export function useStudy(manifest: StudyManifest | undefined, inQuiz: boolean) {
  const session = useQuery(sessionOptions);
  const user = session.data;
  const revision = manifest?.revision;
  const study = useQuery({
    queryKey: ["study-progress", user?.id ?? "guest", revision],
    queryFn: async () =>
      user
        ? (await rpc.sync({ member: user.id, events: [] })).p
        : guest(manifest!),
    enabled: session.isSuccess && !!manifest,
    networkMode: "always",
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });
  const ready = session.isSuccess && study.isSuccess;
  const scope = (user?.id ?? "guest") + ":" + (revision ?? "pending");
  const [local, set] = useState<{ scope: string; value: Study }>(),
    [warn, warning] = useState(false),
    [notice, inform] = useState(""),
    [busy, working] = useState(false);
  const p: Study =
    (local?.scope === scope ? local.value : undefined) ?? study.data ?? init;
  const progressError = session.isError || study.isError;
  const retryProgress = () =>
    session.isError ? session.refetch() : study.refetch();
  const pending = useRef<Change[]>([]),
    lock = useRef(false);
  const { mutateAsync } = useMutation(api.sync.mutationOptions({ retry: 1 }));
  async function sync() {
    if (!ready || !user || lock.current) return;
    lock.current = true;
    working(true);
    try {
      do {
        const events = pending.current.slice(0, 40);
        const res = await mutateAsync({ member: user.id, events });
        pending.current.splice(0, events.length);
        if (!pending.current.length) set({ scope, value: res.p });
      } while (pending.current.length);
      inform("");
    } catch {
      inform("尚有数据未同步，请检查登录或网络后点击立即同步。");
    } finally {
      working(false);
      lock.current = false;
    }
  }
  const wasInQuiz = useRef(false);
  const currentGame = useRef(inQuiz);
  currentGame.current = inQuiz;
  useEffect(() => {
    let cancelled = false,
      checking = false;
    async function refresh() {
      if (
        !revision ||
        checking ||
        document.hidden ||
        currentGame.current ||
        pending.current.length ||
        lock.current
      )
        return;
      checking = true;
      try {
        const { revision: rev } = await queryClient.fetchQuery(catalogOptions);
        if (rev <= revision || cancelled) return;
        const next = await nextSnapshot(rev);
        // The active query and every region change together. An individual
        // practice also holds its original manifest and entries as a safeguard.
        const active = queryClient.getQueryData(snapshotOptions.queryKey);
        if (
          !cancelled &&
          !currentGame.current &&
          !pending.current.length &&
          !lock.current &&
          !document.hidden &&
          active?.revision === revision &&
          next.revision > revision
        )
          activateSnapshot(next);
      } catch {
        /* A failed refresh must never blank a working local snapshot. */
      } finally {
        checking = false;
      }
    }
    const leave = (e: BeforeUnloadEvent) => {
      if (pending.current.length) {
        e.preventDefault();
        e.returnValue = true;
      }
    };
    // Warm boots verify the head in the background; cold downloads skip a
    // redundant catalog request. Also check when the user returns/exits a quiz.
    if (
      !inQuiz &&
      (wasInQuiz.current || (revision && !recentlyVerifiedSnapshot(revision)))
    )
      void refresh();
    wasInQuiz.current = inQuiz;
    const timer = setInterval(refresh, 60000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("online", refresh);
    window.addEventListener("beforeunload", leave);
    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("online", refresh);
      window.removeEventListener("beforeunload", leave);
    };
  }, [inQuiz, revision]);
  function record(action: Action) {
    if (!ready || !manifest) return;
    const event: Change = {
      ...action,
      at: Date.now(),
      key: crypto.randomUUID(),
      day: date(),
    };
    const local = apply(
      p,
      event,
      action.kind === "answer" ? manifest.epochs[action.id] : 1,
    );
    set({ scope, value: local });
    if (!user) {
      try {
        localStorage.setItem(guestKey, JSON.stringify(local));
      } catch {
        warning(true);
      }
      return;
    }
    pending.current.push(event);
    void sync();
  }
  async function logout() {
    if (pending.current.length) throw Error("请先同步未保存的作答");
    await authRequest("sign-out");
    if (user) await eraseUserClips(user.id).catch(() => {});
    queryClient.clear();
    location.replace("/");
  }
  return {
    p,
    record,
    warn,
    user,
    busy,
    reloadBlocked: !ready || warn || busy || pending.current.length > 0,
    canReload: () =>
      ready &&
      !warn &&
      !currentGame.current &&
      !lock.current &&
      !pending.current.length,
    notice,
    ready,
    progressError,
    retryProgress,
    status: busy ? "同步中…" : notice ? "待同步" : "已同步",
    sync,
    logout,
    dismiss: () => inform(""),
  };
}
export type Cloud = ReturnType<typeof useStudy>;
