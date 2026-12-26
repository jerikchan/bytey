import {
  align,
  type Attempt,
} from "../../../../../packages/contracts/speaking";
export function grade(r: Attempt, ref: string) {
  return r.mode === "repeat" ? align(ref, r.original).score : r.report?.overall;
}
