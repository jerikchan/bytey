import { z } from "zod";
import { idSchema } from "./schemas";

const turn = z.strictObject({
  user: z.string().max(2000),
  assistant: z.string().trim().min(1).max(3200),
});
const message = z.string().trim().min(1).max(2000);
const history = z.array(turn).max(6);
const conversation = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("learn"),
    history,
    message,
    review: z.string().max(2400).optional(),
  }),
  z.strictObject({ action: z.literal("start") }),
  z.strictObject({
    action: z.literal("reply"),
    history: history.min(1),
    message,
  }),
  z.strictObject({ action: z.literal("finish"), history: history.min(2) }),
]);
export const reviewInput = z
  .strictObject({
    member: z.uuid(),
    qid: idSchema,
    version: z.int().positive(),
    answer: z.string().trim().max(8000),
    conversation: conversation.optional(),
  })
  .refine((input) => !!input.answer || !!input.conversation);

export type Conversation = z.infer<typeof conversation>;
export type Turn = z.infer<typeof turn>;
export type ReviewInput = z.infer<typeof reviewInput>;
