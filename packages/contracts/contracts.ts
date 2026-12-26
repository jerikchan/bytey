import { oc } from "@orpc/contract";
import { z } from "zod";
import type { Study, Change } from "./study";
const id = z.string().regex(/^[A-Z][A-Z0-9-]{1,23}$/);
const day = z.string().regex(/^20\d\d-([1-9]|1[012])-([1-9]|[12]\d|3[01])$/);
const count = z.int().min(0).max(1000000);
const unit = z.int().min(0).max(999);
const goal = z.int().refine((n) => [30, 50, 100, 150].includes(n));
const base = { key: z.uuid(), at: z.int().positive(), day };
const change = z.discriminatedUnion("kind", [
  z.object({
    ...base,
    kind: z.literal("answer"),
    id,
    version: z.int().positive(),
    choice: z.int().min(-1).max(3),
    ok: z.boolean(),
    oral: z.boolean(),
    ms: z.int().min(0).max(86400000),
  }),
  z.object({ ...base, kind: z.literal("save"), id, on: z.boolean() }),
  z.object({ ...base, kind: z.literal("unit"), value: unit }),
  z.object({ ...base, kind: z.literal("goal"), value: goal }),
  z.object({ ...base, kind: z.literal("bonus"), value: unit }),
]);
const text = z.string().max(4000),
  required = z.string().trim().min(1).max(4000);
export const cardSchema = z.object({
  id,
  title: required.max(160),
  en: required,
  zh: required,
  code: text,
  answer: required,
  say: required,
  trap: text,
  extra: text,
  follow: text,
  refs: z.array(z.url({ protocol: /^https$/ })).max(10),
  solutions: z.array(z.string().max(16000)).max(6),
  p: z.enum(["P0", "P1", "P2", "P3"]),
  kind: z.enum(["A", "B", "C", "D"]),
  options: z
    .array(required.max(500))
    .min(2)
    .max(4)
    .refine((a) => new Set(a).size === a.length)
    .optional(),
});
export type Identity = { id: string; name: string; role: "learner" | "admin" };
export type Entry = {
  version: number;
  epoch?: number;
  slot: number;
  q: z.infer<typeof cardSchema>;
};
export const contract = {
  sync: oc
    .input(z.object({ member: z.uuid(), events: z.array(change).max(40) }))
    .output(z.custom<{ p: Study; rev: number }>()),
  history: oc
    .input(z.object({ member: z.uuid() }))
    .output(z.custom<Change[]>()),
  admin: {
    publish: oc
      .input(
        z.object({
          q: cardSchema,
          version: count,
          slot: z.int().min(0),
          base: z.int().positive(),
          reset: z.boolean(),
        }),
      )
      .output(z.object({ version: z.number() })),
    overview: oc.output(
      z.custom<{ users: number; events: number; versions: number }>(),
    ),
  },
};
