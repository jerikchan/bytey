import { ORPCError } from "@orpc/client";

const temporary = new Set([408, 425, 500, 502, 503, 504]);
export class StudyReadUnavailable extends Error {
  constructor(
    public status?: number,
    cause?: unknown,
  ) {
    super(
      status
        ? "Study read temporarily unavailable (" + status + ")"
        : "Study connection interrupted",
      { cause },
    );
    this.name = "StudyReadUnavailable";
  }
}
export function isTemporaryStudyStatus(status: number) {
  return temporary.has(status);
}
// One bounded retry only for safe, idempotent public reads. No write/AI retries here.
export const studyReadRetry = {
  retry: (failures: number, error: unknown) =>
    failures < 1 &&
    (typeof navigator === "undefined" || navigator.onLine !== false) &&
    (error instanceof StudyReadUnavailable ||
      (error instanceof ORPCError && isTemporaryStudyStatus(error.status))),
  retryDelay: 350,
};
