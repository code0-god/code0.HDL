import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { clientIp, rateLimit, TRUSTED_PROXY_HOPS } from "./lab/rateLimit";

const JSON_BODY_TIMEOUT_MS = 5_000;
// Bounds the versioned trace before parsing it.
const MAX_JSON_BODY_BYTES = 1024 * 1024;
const ALLOWED_ORIGINS = (process.env.PRACTICE_ALLOWED_ORIGINS ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);


export type CorsHeaders = Readonly<Record<string, string>>;

export type JsonBodyResult =
  | Readonly<{ readonly ok: true; readonly value: unknown }>
  | Readonly<{
      readonly ok: false;
      readonly status: 400 | 408 | 413;
      readonly error: "invalid JSON body" | "request body timeout" | "request body too large";
    }>;

function trustedForwardedHeader(request: NextRequest, name: "x-forwarded-host" | "x-forwarded-proto"): string | undefined {
  if (TRUSTED_PROXY_HOPS < 1) return undefined;
  const values = (request.headers.get(name) ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  return values.length >= TRUSTED_PROXY_HOPS ? values[values.length - TRUSTED_PROXY_HOPS] : undefined;
}

function isOriginAllowed(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;

  try {
    const protocol = trustedForwardedHeader(request, "x-forwarded-proto") ?? "http";
    const host = trustedForwardedHeader(request, "x-forwarded-host") ?? request.headers.get("host");
    if (host && new URL(origin).origin === new URL(`${protocol}://${host}`).origin) return true;
  } catch {
    return false;
  }
  return ALLOWED_ORIGINS.includes(origin);
}

function corsHeaders(request: NextRequest): CorsHeaders {
  return {
    "Access-Control-Allow-Origin": request.headers.get("origin") ?? "",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    Vary: "Origin",
  };
}

export async function OPTIONS(request: NextRequest): Promise<NextResponse> {
  if (!isOriginAllowed(request)) {
    return NextResponse.json({ error: "origin_not_allowed" }, { status: 403 });
  }
  return new NextResponse(null, { status: 200, headers: corsHeaders(request) });
}

export async function readJsonBody(request: NextRequest): Promise<JsonBodyResult> {
  const reader = request.body?.getReader();
  if (!reader) return { ok: false, status: 400, error: "invalid JSON body" };

  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytesRead = 0;
  let json = "";
  let streamDone = false;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  const timeout = new Promise<null>((resolveTimeout) => {
    timeoutId = setTimeout(() => resolveTimeout(null), JSON_BODY_TIMEOUT_MS);
  });

  try {
    while (true) {
      const chunk = await Promise.race([reader.read(), timeout]);
      if (chunk === null) {
        void reader.cancel().catch(() => undefined);
        return { ok: false, status: 408, error: "request body timeout" };
      }
      if (chunk.done) {
        streamDone = true;
        break;
      }

      bytesRead += chunk.value.byteLength;
      if (bytesRead > MAX_JSON_BODY_BYTES) {
        void reader.cancel().catch(() => undefined);
        return { ok: false, status: 413, error: "request body too large" };
      }
      json += decoder.decode(chunk.value, { stream: true });
    }

    json += decoder.decode();
    const value: unknown = JSON.parse(json);
    return { ok: true, value };
  } catch {
    if (!streamDone) void reader.cancel().catch(() => undefined);
    return { ok: false, status: 400, error: "invalid JSON body" };
  } finally {
    if (timeoutId !== null) clearTimeout(timeoutId);
    if (streamDone) reader.releaseLock();
  }
}

export async function withGradeBoundary(
  request: NextRequest,
  operation: (cors: CorsHeaders, client: string) => Promise<NextResponse>
): Promise<NextResponse> {
  if (!isOriginAllowed(request)) {
    return NextResponse.json(
      {
        error: "origin_not_allowed",
        message: "This origin may not submit observations.",
      },
      { status: 403 }
    );
  }

  const cors = corsHeaders(request);
  const client = clientIp(request);
  const limit = rateLimit(client);
  if (!limit.ok) {
    return NextResponse.json(
      {
        error: "rate_limited",
        message: `Too many requests. Retry in ${limit.retryAfterSeconds}s.`,
        retryAfter: limit.retryAfterSeconds,
      },
      { status: 429, headers: { ...cors, "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  return operation(cors, client);
}
