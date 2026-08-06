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
 * How many proxies in front of this app are ours.
 *
 * `x-forwarded-for` is a list a client can start and every proxy appends to, so
 * the leftmost entry is whatever the caller typed. Counting from the right is
 * the only way to reach an entry a proxy wrote: with one trusted hop the last
 * entry is the address that hop saw, whatever the caller prefixed to it.
 *
 * 0 means nothing in front, and then no entry in the header is worth anything —
 * see clientIp.
 */
const TRUSTED_PROXY_HOPS = Number(process.env.TRUSTED_PROXY_HOPS ?? 0);

/**
 * The address the rate limit is charged to.
 *
 * SECURITY: this used to read the leftmost `x-forwarded-for` entry, which is
 * the caller's to write. Rotating the header reset the budget on every request
 * — verified against a running instance, 12 requests on one forged address hit
 * 429 and the next 6 on fresh forged addresses all passed. Behind a tunnel that
 * appends rather than replaces, which is what ngrok does, that is the whole
 * limit gone.
 *
 * Set TRUSTED_PROXY_HOPS to the number of proxies you run. Unset means none,
 * and then every caller shares one budget rather than each caller minting their
 * own — a limit that is too strict is a nuisance, a limit that is bypassable is
 * not a limit.
 */
export function clientIp(req: Request): string {
  if (TRUSTED_PROXY_HOPS < 1) return "unproxied";

  const chain = (req.headers.get("x-forwarded-for") ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);

  // Shorter than promised: something in the chain did not append. Charge the
  // leftmost rather than nothing — it is the most specific value present.
  if (chain.length < TRUSTED_PROXY_HOPS) {
    return chain[0] ?? req.headers.get("x-real-ip") ?? "unproxied";
  }
  return chain[chain.length - TRUSTED_PROXY_HOPS];
}

/** Test seam — the fixed window is process-global otherwise. */
export function __resetRateLimit() {
  hits.clear();
}
