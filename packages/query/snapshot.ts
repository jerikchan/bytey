import Dexie, { type Table } from "dexie";
import { queryOptions } from "@tanstack/react-query";
import {
  studySnapshotSchema,
  type StudySnapshot,
} from "../contracts/study-read";
import { publicRpc, queryClient } from "./transport";
import { studyReadRetry } from "./study-retry";

type Stored = { key: "active"; format: 1; snapshot: StudySnapshot };
let db: Dexie | undefined;
function storage(): Table<Stored, string> {
  if (!db) {
    db = new Dexie("bytey-study-cache");
    db.version(1).stores({ snapshots: "key" });
  }
  return db.table("snapshots");
}
async function readStored() {
  try {
    const row = await storage().get("active");
    if (row?.format !== 1) return undefined;
    const result = studySnapshotSchema.safeParse(row.snapshot);
    return result.success ? result.data : undefined;
  } catch {
    return undefined;
  }
}
// A blocked or unavailable IndexedDB must not prevent a first network load.
async function cachedSnapshot() {
  let timer: number | undefined;
  try {
    return await Promise.race([
      readStored(),
      new Promise<undefined>((r) => {
        timer = window.setTimeout(r, 350);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}
async function persist(snapshot: StudySnapshot) {
  try {
    const table = storage();
    // Single atomic replacement. Never let an older tab overwrite a later revision.
    await db!.transaction("rw", table, async () => {
      const old = await table.get("active");
      if (
        old?.format !== 1 ||
        !studySnapshotSchema.safeParse(old.snapshot).success ||
        old.snapshot.revision <= snapshot.revision
      )
        await table.put({ key: "active", format: 1, snapshot });
    });
  } catch {
    /* Private browsing/storage quotas: network + memory remain usable. */
  }
}
let verifiedAt = 0,
  verifiedRevision = 0;
async function download(release?: number) {
  const result = studySnapshotSchema.parse(
    await publicRpc.study.snapshot(release === undefined ? {} : { release }),
  );
  if (release !== undefined && result.revision !== release)
    throw Error("题库版本不一致");
  verifiedAt = Date.now();
  verifiedRevision = result.revision;
  return result;
}
export const snapshotOptions = queryOptions({
  queryKey: ["study-snapshot", 1, "active"],
  queryFn: async () => {
    const cached = await cachedSnapshot();
    if (cached) return cached;
    const next = await download();
    void persist(next);
    return next;
  },
  staleTime: Infinity,
  gcTime: Infinity,
  networkMode: "always" as const,
  ...studyReadRetry,
});
export function recentlyVerifiedSnapshot(revision: number) {
  return verifiedRevision === revision && Date.now() - verifiedAt < 15000;
}
export function nextSnapshot(release: number) {
  return queryClient.fetchQuery(
    queryOptions({
      queryKey: ["study-snapshot", 1, "candidate", release],
      queryFn: () => download(release),
      staleTime: Infinity,
      gcTime: 60000,
      networkMode: "always" as const,
      ...studyReadRetry,
    }),
  );
}
export function activateSnapshot(next: StudySnapshot) {
  queryClient.setQueryData(snapshotOptions.queryKey, next);
  void persist(next);
}
