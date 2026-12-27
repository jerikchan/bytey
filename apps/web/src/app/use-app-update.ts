import { useCallback, useEffect, useRef, useState } from "react";

type Build = { version: string; buildId: string };
type Candidate = {
  worker: ServiceWorker;
  build: Build;
  phase: "waiting" | "active";
};
export const appBuild: Build = {
  version:
    document.querySelector<HTMLMetaElement>('meta[name="bytey-version"]')
      ?.content ?? "开发版",
  buildId:
    document.querySelector<HTMLMetaElement>('meta[name="bytey-build"]')
      ?.content ?? "",
};
function workerBuild(worker: ServiceWorker): Promise<Build | undefined> {
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    function finish(value?: Build) {
      clearTimeout(timer);
      channel.port1.close();
      resolve(value);
    }
    const timer = setTimeout(() => finish(), 1200);
    channel.port1.onmessage = (event) => {
      const b = event.data;
      finish(
        typeof b?.version === "string" && /^[a-f0-9]{16}$/.test(b?.buildId)
          ? b
          : undefined,
      );
    };
    try {
      worker.postMessage({ type: "GET_BUILD" }, [channel.port2]);
    } catch {
      finish();
    }
  });
}
const cacheReady =
  "应用资源已缓存；公开题库可从本地快照读取，账号验证、同步和评测需要联网。";
export function useAppUpdate(safeAuto: boolean, canReload: () => boolean) {
  const [offline, setOffline] = useState("");
  const [status, setStatus] = useState("正在检查应用版本…");
  const [candidate, setCandidate] = useState<Candidate>();
  const [manualTarget, setManualTarget] = useState("");
  const safe = useRef(canReload);
  safe.current = canReload;
  const registration = useRef<ServiceWorkerRegistration | undefined>(undefined);
  const checking = useRef(false);
  const lastCheck = useRef(0);
  const attempted = useRef("");
  const activating = useRef<ServiceWorker | undefined>(undefined);
  const inspection = useRef(0);
  const inspect = useCallback(async () => {
    const reg = registration.current;
    if (!reg) return;
    const stamp = ++inspection.current;
    const waiting = reg.waiting;
    const worker = waiting ?? navigator.serviceWorker.controller;
    if (!worker) return;
    if (reg.active) setOffline(cacheReady);
    const build = await workerBuild(worker);
    if (
      stamp !== inspection.current ||
      worker !== (reg.waiting ?? navigator.serviceWorker.controller)
    )
      return;
    if (build && (waiting || build.buildId !== appBuild.buildId)) {
      setCandidate({ worker, build, phase: waiting ? "waiting" : "active" });
      setStatus("新版本已准备就绪");
    } else {
      setCandidate(undefined);
      setStatus(
        reg.installing
          ? "正在后台下载更新…"
          : build
            ? "当前已是最新可用版本"
            : "当前页面可用，离线版本尚未确认",
      );
    }
  }, []);
  const check = useCallback(
    async (manual = false) => {
      const reg = registration.current;
      if (
        !reg ||
        checking.current ||
        (!manual && Date.now() - lastCheck.current < 30000)
      )
        return;
      checking.current = true;
      lastCheck.current = Date.now();
      if (manual) setStatus("正在检查应用版本…");
      try {
        await reg.update();
        await inspect();
      } catch {
        setStatus("暂时无法检查更新，仍可继续使用当前版本");
      } finally {
        checking.current = false;
      }
    },
    [inspect],
  );
  useEffect(() => {
    if (
      !import.meta.env.PROD ||
      !appBuild.buildId ||
      location.protocol === "file:" ||
      !("serviceWorker" in navigator)
    ) {
      setStatus("当前环境不支持应用自动更新");
      return;
    }
    let cancelled = false;
    const cleanup: (() => void)[] = [];
    const watch = (worker: ServiceWorker | null) => {
      if (!worker) return;
      const change = () => {
        if (cancelled) return;
        if (worker.state === "redundant") {
          setStatus("更新下载未完成，继续使用当前版本");
          if (!registration.current?.active)
            setOffline("离线缓存未完成，联网后请重试。");
        } else if (
          worker.state === "installed" ||
          worker.state === "activated"
        ) {
          setTimeout(() => {
            if (!cancelled) void inspect();
          }, 0);
        }
      };
      worker.addEventListener("statechange", change);
      cleanup.push(() => worker.removeEventListener("statechange", change));
      change();
    };
    setOffline("正在缓存应用资源…");
    const changeController = () => void inspect();
    const resume = () => {
      if (!document.hidden) {
        void inspect();
        void check();
      }
    };
    navigator.serviceWorker.addEventListener(
      "controllerchange",
      changeController,
    );
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("focus", resume);
    window.addEventListener("online", resume);
    let timer: ReturnType<typeof setInterval> | undefined;
    navigator.serviceWorker
      .register("/sw.js", { updateViaCache: "none" })
      .then((reg) => {
        if (cancelled) return;
        registration.current = reg;
        const found = () => {
          setStatus("正在后台下载更新…");
          watch(reg.installing);
        };
        reg.addEventListener("updatefound", found);
        cleanup.push(() => reg.removeEventListener("updatefound", found));
        if (reg.installing) watch(reg.installing);
        if (reg.active) setOffline(cacheReady);
        void inspect();
        void check();
        timer = setInterval(resume, 300000);
      })
      .catch(() => {
        if (cancelled) return;
        setOffline("离线缓存不可用，请联网使用。");
        setStatus("应用更新暂不可用");
      });
    return () => {
      cancelled = true;
      inspection.current++;
      cleanup.forEach((fn) => fn());
      clearInterval(timer);
      registration.current = undefined;
      navigator.serviceWorker.removeEventListener(
        "controllerchange",
        changeController,
      );
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("focus", resume);
      window.removeEventListener("online", resume);
    };
  }, [check, inspect]);
  useEffect(() => {
    if (
      !candidate ||
      document.hidden ||
      !safe.current() ||
      !(safeAuto || manualTarget === candidate.build.buildId)
    )
      return;
    if (candidate.phase === "waiting") {
      // Request activation only after the complete new shell has been cached.
      if (activating.current === candidate.worker) return;
      activating.current = candidate.worker;
      candidate.worker.postMessage({
        type: "ACTIVATE_UPDATE",
        buildId: candidate.build.buildId,
      });
      return;
    }
    const id = candidate.build.buildId;
    if (attempted.current === id) return;
    if (manualTarget !== id) {
      try {
        if (sessionStorage.getItem("bytey-update-attempt") === id) {
          setStatus("新版已就绪；若页面仍是旧版，请手动更新");
          return;
        }
      } catch {
        /* storage can be unavailable */
      }
    }
    attempted.current = id;
    try {
      sessionStorage.setItem("bytey-update-attempt", id);
    } catch {}
    location.reload();
  }, [safeAuto, candidate, manualTarget]);
  function applyUpdate() {
    if (!candidate || !safe.current()) {
      setStatus("请先完成当前练习并同步进度，再更新");
      return;
    }
    attempted.current = "";
    activating.current = undefined;
    try {
      sessionStorage.removeItem("bytey-update-attempt");
    } catch {}
    setManualTarget(candidate.build.buildId);
    // A fresh candidate object also allows a retry of the same update.
    setCandidate({ ...candidate });
  }
  return {
    offline,
    status,
    candidate: candidate?.build,
    checkUpdate: () => check(true),
    applyUpdate,
  };
}
