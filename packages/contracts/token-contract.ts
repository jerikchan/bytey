import { z } from "zod";
export const tokenScope = z.enum(["read", "preview", "publish", "rollback"]);
export const tokenInput = z.strictObject({
  label: z.string().trim().min(1).max(80),
  scopes: z.array(tokenScope).min(1).max(4),
  hours: z.int().min(1).max(720),
});
export const tokenResult = z.object({
  id: z.uuid(),
  token: z.string(),
  expires: z.number(),
  scopes: z.array(tokenScope),
});
export const tokenList = z.array(
  z.object({
    id: z.uuid(),
    label: z.string(),
    scopes: z.string(),
    expires: z.number(),
    revoked: z.number().nullable(),
  }),
);
export type TokenInput = z.infer<typeof tokenInput>;
