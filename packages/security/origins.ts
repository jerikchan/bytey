// Domain routing, OAuth provider enrollment and user identity are different policies.
// Never infer application trust from a login provider or from forwarded headers.
export type SocialProvider = "github" | "google";
export type OriginConfig = {
  APP_ALLOWED_ORIGINS?: string;
  GITHUB_OAUTH_ALLOWED_ORIGINS?: string;
  GOOGLE_OAUTH_ALLOWED_ORIGINS?: string;
};

function parseOriginList(value?: string): ReadonlySet<string> {
  const origins = new Set<string>();
  for (const entry of (value ?? "").split(",")) {
    const candidate = entry.trim();
    if (!candidate) continue;
    try {
      const url = new URL(candidate);
      const localHttp =
        url.protocol === "http:" &&
        ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
      if (
        (url.protocol !== "https:" && !localHttp) ||
        url.username ||
        url.password ||
        url.pathname !== "/" ||
        url.search ||
        url.hash ||
        url.hostname.includes("*")
      )
        continue;
      origins.add(url.origin);
    } catch {
      // Invalid entries never grant access. An empty list denies all.
    }
  }
  return origins;
}

export function applicationOriginAllowed(env: OriginConfig, origin: string) {
  return parseOriginList(env.APP_ALLOWED_ORIGINS).has(origin);
}

export function oauthOriginAllowed(
  env: OriginConfig,
  origin: string,
  provider: SocialProvider,
) {
  const configured =
    provider === "github"
      ? env.GITHUB_OAUTH_ALLOWED_ORIGINS
      : env.GOOGLE_OAUTH_ALLOWED_ORIGINS;
  return (
    applicationOriginAllowed(env, origin) &&
    parseOriginList(configured).has(origin)
  );
}

// Better Auth must derive its host from the validated request URL, never an
// incoming Host / X-Forwarded-* value supplied by a client.
export function sameOriginAuthHeaders(request: Request) {
  const headers = new Headers(request.headers);
  headers.set("host", new URL(request.url).host);
  headers.delete("x-forwarded-host");
  headers.delete("x-forwarded-proto");
  headers.delete("x-forwarded-port");
  headers.delete("forwarded");
  return headers;
}
