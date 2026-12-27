import type { Card } from "../../lib/course";
import type { Mode } from "../../../../../packages/contracts/speaking";
export type Listen = (s: string, speed?: number) => void;
export type Props = {
  qid: string;
  q: Card;
  version: number;
  voiceVersions?: number[];
  member?: string;
  listen: Listen;
  initial: Mode;
  onBusy: (b: boolean) => void;
};
