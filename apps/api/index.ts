import type { ScheduledController } from "@cloudflare/workers-types";
import type { Env } from "../../packages/auth";
import { app } from "./router";
export default {
  fetch: app.fetch,
  async scheduled(_event: ScheduledController, env: Env) {
    const now = Date.now();
    await env.DB.batch([
      env.DB.prepare("DELETE FROM speaking_usage WHERE started<?").bind(
        now - 7 * 86400000,
      ),
      env.DB.prepare("DELETE FROM bank_previews WHERE expires<=?").bind(now),
      env.DB.prepare("DELETE FROM session WHERE expiresAt<=?").bind(now),
      env.DB.prepare("DELETE FROM drafts WHERE created<(?/1000)-86400").bind(
        now,
      ),
    ]);
  },
};
