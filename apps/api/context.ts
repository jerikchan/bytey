import { implement, ORPCError } from "@orpc/server";
import type { Identity } from "../../packages/contracts/contracts";
import { contract } from "../../packages/contracts/contracts";
import type { Env } from "../../packages/auth";
export type RpcContext = {
  env: Env;
  origin: string;
  db: Env["DB"];
  user: Identity | null;
  hasBearer: boolean;
};
export const os = implement(contract).$context<RpcContext>();
export function requireUser(context: RpcContext) {
  if (!context.user)
    throw new ORPCError("UNAUTHORIZED", { message: "请重新登录" });
  return context.user;
}
export function requireAdmin(context: RpcContext) {
  const user = requireUser(context);
  if (user.role !== "admin" || context.hasBearer)
    throw new ORPCError("FORBIDDEN", { message: "需要管理员浏览器会话" });
  return user;
}
export const deny = (): never => {
  throw new ORPCError("FORBIDDEN");
};
export const bad = (): never => {
  throw new ORPCError("BAD_REQUEST");
};
