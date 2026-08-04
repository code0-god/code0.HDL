/**
 * Per-IP request budget for the anonymous lab endpoints.
 *
 * ponytail: in-process fixed window, single self-hosted node. Move to Redis
 * only if the lab ever runs more than one instance.
 */
const hits = new Map<string, number[]>();

export interface RateLimitResult {
  ok: boolean;
  retryAfterSeconds: number;
}

export function rateLimit(
  key: string,
  max = 12,
  windowMs = 60_000
): RateLimitResult {
  const now = Date.now();
  const cutoff = now - windowMs;
  const recent = (hits.get(key) ?? []).filter((t) => t > cutoff);

  if (recent.length >= max) {
    hits.set(key, recent);
    const retryMs = recent[0] + windowMs - now;
    return { ok: false, retryAfterSeconds: Math.max(1, Math.ceil(retryMs / 1000)) };
  }

  recent.push(now);
  hits.set(key, recent);

  // Keep the map from growing without bound on a long-lived process.
  if (hits.size > 5000) {
    for (const [k, v] of hits) {
      if (v.every((t) => t <= cutoff)) hits.delete(k);
    }
  }

  return { ok: true, retryAfterSeconds: 0 };
}

/**
 * SECURITY: `x-forwarded-for` is client-controlled unless a reverse proxy
 * overwrites it. Deploying the lab with the app directly on the internet lets
 * an attacker rotate this header and bypass the limit entirely. The lab MUST
 * sit behind a proxy (nginx/Caddy/Cloudflare) configured to *replace*, not
 * append to, this header.
 */
export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}

/** Test seam — the fixed window is process-global otherwise. */
export function __resetRateLimit() {
  hits.clear();
}
