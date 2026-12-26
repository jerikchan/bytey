import { units, priority, phrases, cards } from "./baseline";
import { plan, statements } from "../contracts/bank";
const changes = Object.values(cards).map(({ id, ...set }) => ({
  id,
  version: 0,
  impact: "major",
  set,
}));
export const seed = () =>
  statements(
    plan(
      { revision: 0, items: [], units: [], priority: [], phrases: [] },
      {
        base: 0,
        reason: "Bytey 2.3 baseline",
        changes,
        course: { units, priority, phrases },
      },
    ),
    "seed",
  );
