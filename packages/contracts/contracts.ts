import { oc, eventIterator } from "@orpc/contract";
import { z } from "zod";
import {
  idSchema,
  cardSchema,
  entrySchema,
  identitySchema,
  changeSchema,
  studySchema,
} from "./schemas";
import { courseSchema } from "./bank";
import {
  voiceFilter,
  voiceReview,
  voiceDelete,
  voiceUpload,
  attemptSchema,
  historySchema,
} from "./voice-contract";
import {
  tokenInput,
  tokenResult,
  tokenList,
  tokenScope,
} from "./token-contract";
export { cardSchema, type Entry, type Identity } from "./schemas";

const ok = z.object({ ok: z.boolean() });
export const librarySchema = courseSchema.extend({
  revision: z.int().positive(),
  items: z.array(entrySchema),
});
export const contract = {
  sync: oc
    .input(
      z.object({ member: z.uuid(), events: z.array(changeSchema).max(40) }),
    )
    .output(z.object({ p: studySchema, rev: z.int().nonnegative() })),
  history: oc
    .input(z.object({ member: z.uuid() }))
    .output(z.array(changeSchema)),
  account: {
    session: oc.output(identitySchema.nullable()),
    providers: oc.output(z.object({ github: z.boolean(), google: z.boolean() })),
    claimOwner: oc
      .input(z.object({ code: z.string().regex(/^[0-9a-f]{48}$/) }))
      .output(ok),
  },
  admin: {
    publish: oc
      .input(
        z.object({
          q: cardSchema,
          version: z.int().nonnegative(),
          slot: z.int().nonnegative(),
          base: z.int().positive(),
          reset: z.boolean(),
        }),
      )
      .output(z.object({ version: z.number() })),
    overview: oc.output(
      z.object({ users: z.number(), events: z.number(), versions: z.number() }),
    ),
    library: oc.output(librarySchema),
    tokens: {
      list: oc.output(tokenList),
      issue: oc.input(tokenInput).output(tokenResult),
      revoke: oc
        .input(z.object({ id: z.uuid() }))
        .output(z.object({ revoked: z.boolean() })),
    },
  },
  reviewAnswer: oc
    .input(
      z.strictObject({
        member: z.uuid(),
        qid: idSchema,
        version: z.int().positive(),
        answer: z.string().trim().min(1).max(8000),
      }),
    )
    .output(eventIterator(z.string().min(1).nullable())),
  speaking: {
    history: oc.input(voiceFilter).output(historySchema),
    delete: oc.input(voiceDelete).output(ok),
    evaluate: oc.input(voiceReview).output(attemptSchema),
    transcribe: oc.input(voiceUpload).output(attemptSchema),
  },
};
