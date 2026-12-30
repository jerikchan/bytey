import { createMiddleware } from "hono/factory";
import { auth, type App } from "../../../packages/auth";
import type { Identity } from "../../../packages/contracts/contracts";
import { sameOriginAuthHeaders } from "../../../packages/security/origins";

// Resolve identity only after public routes. OAuth enrollment is never required
// for ordinary email/password sessions or for reading an existing session.
export const resolveSession = createMiddleware<App>(async (c, next) => {
  c.set("user", null);
  if (c.req.header("cookie")) {
    const headers = sameOriginAuthHeaders(c.req.raw);
    const session = await auth(c.env, c.req.raw).api.getSession({ headers });
    if (session) {
      const role = await c.env.DB.prepare("SELECT role FROM members WHERE id=?")
        .bind(session.user.id)
        .first<Identity["role"]>("role");
      if (role)
        c.set("user", { id: session.user.id, name: session.user.name, role });
    }
  }
  await next();
});
