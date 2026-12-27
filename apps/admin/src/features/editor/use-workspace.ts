import { useState, useEffect } from "react";
import { questionIssues } from "../../../../../packages/contracts/question";
import { useMutation } from "@tanstack/react-query";
import { api, queryClient, rpc } from "../../../../../packages/query/client";
import {
  cardSchema,
  type Entry,
} from "../../../../../packages/contracts/contracts";
function blank(): Entry {
  return {
    slot: 0,
    version: 0,
    q: {
      id: "X" + crypto.randomUUID().slice(0, 8).toUpperCase(),
      title: "",
      en: "",
      zh: "",
      options: undefined,
      answer: "",
      say: "",
      p: "P1",
      kind: "D",
      code: "",
      extra: "",
      solutions: [],
      trap: "",
      follow: "",
      refs: [],
    },
  };
}
export function useWorkspace() {
  const [base, updateBase] = useState(0),
    [lessonNames, setNames] = useState<string[]>([]),
    [reset, setReset] = useState(false);
  const [items, load] = useState<Entry[]>([]),
    [item, edit] = useState<Entry | null>(null),
    [search, find] = useState(""),
    [msg, note] = useState(""),
    [busy, wait] = useState(false),
    [stats, show] = useState({ users: 0, events: 0, versions: 0 }),
    [raw, write] = useState(""),
    [dirty, touch] = useState(false);
  async function refresh(id?: string) {
    const [data, totals] = await Promise.all([
      queryClient.fetchQuery(api.admin.library.queryOptions({ staleTime: 0 })),
      queryClient.fetchQuery(api.admin.overview.queryOptions({ staleTime: 0 })),
    ]);
    load(data.items);
    updateBase(data.revision);
    setNames([
      ...data.units.flatMap((u) =>
        u.lessons.map((l) => u.name + " / " + l.title),
      ),
      "归档（不参与学习）",
    ]);
    show(totals);
    select(data.items.find((x) => x.q.id === id) || data.items[0]);
  }
  useEffect(() => {
    void refresh().catch(() => note("读取失败，请刷新页面检查登录状态"));
  }, []);
  useEffect(() => {
    function warn(e: BeforeUnloadEvent) {
      if (dirty) e.preventDefault();
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  function select(x: Entry) {
    edit(x);
    setReset(false);
    write("");
    note("");
    touch(false);
  }
  function choose(x: Entry) {
    if (!dirty || confirm("放弃尚未发布的修改？")) select(x);
  }
  const filtered = items.filter((x) =>
    [x.q.id, x.q.title, x.q.en, x.q.zh]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  const q = item?.q;
  function change(delta: Partial<Entry["q"]>) {
    if (item) {
      touch(true);
      note("");
      edit({ ...item, q: { ...item.q, ...delta } });
    }
  }
  const publishMutation = useMutation(api.admin.publish.mutationOptions());
  async function publish() {
    if (!item || busy) return;
    const checked = cardSchema.safeParse(item.q);
    if (!checked.success)
      return note(
        "检查字段 " +
          checked.error.issues[0].path.join(".") +
          " · " +
          checked.error.issues[0].message,
      );
    const issues = questionIssues(checked.data);
    if (issues.length) return note(issues.join("；"));
    if (!item.version && !/^X[A-Z0-9-]+$/.test(item.q.id))
      return note("新题号需以 X 开头");
    if (!confirm("确认发布到公开题库？请检查隐私、来源与答案。")) return;
    wait(true);
    try {
      const { version } = await publishMutation.mutateAsync({
        ...item,
        base,
        reset,
      });
      await refresh(item.q.id);
      touch(false);
      note("已发布 v" + version + "，学习端刷新后生效。");
    } catch (e) {
      note(
        (e as any).code === "CONFLICT"
          ? "题号或版本冲突，请刷新后重试。"
          : "发布失败，请检查字段、来源链接和权限。",
      );
    } finally {
      wait(false);
    }
  }

  function newQuestion() {
    choose(blank());
  }
  function changeSlot(slot: number) {
    if (item) {
      touch(true);
      edit({ ...item, slot });
    }
  }
  function importJson() {
    if (!item) return;
    try {
      change({
        options: undefined,
        questionType: undefined,
        taskType: undefined,
        answerMode: undefined,
        correctIndices: undefined,
        codeLanguage: undefined,
        difficulty: undefined,
        topics: undefined,
        verification: undefined,
        feedback: undefined,
        speaking: undefined,
        ...cardSchema.parse(JSON.parse(raw)),
        id: item.q.id,
      });
      write("");
    } catch {
      note("题目 JSON 格式或字段无效");
    }
  }
  return {
    items,
    stats,
    search,
    find,
    filtered,
    q,
    item,
    choose,
    newQuestion,
    change,
    changeSlot,
    lessonNames,
    reset,
    setReset,
    raw,
    write,
    importJson,
    msg,
    dirty,
    busy,
    publish,
  };
}
export type WorkspaceModel = ReturnType<typeof useWorkspace>;
