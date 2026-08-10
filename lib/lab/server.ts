import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { clientIp, rateLimit, TRUSTED_PROXY_HOPS } from "./rateLimit";
import { pistonMemoryLimits } from "./runtimes";
import type { LabFile, LabToolchain } from "./runtimes";

const PISTON_URLS: Readonly<Record<PistonTarget, string | undefined>> = {
  public: process.env.PISTON_PUBLIC_URL,
  grading: process.env.PISTON_GRADING_URL,
};
const MAX_CONCURRENT_JOBS = Number(process.env.PISTON_MAX_CONCURRENT_JOBS ?? 8);
const PISTON_FETCH_TIMEOUT_MS = 120_000;
const JSON_BODY_TIMEOUT_MS = 5_000;
// Covers six-byte JSON escapes for 256 KiB source, 16 KiB stdin, and metadata.
const MAX_JSON_BODY_BYTES = 2 * 1024 * 1024;
const ALLOWED_ORIGINS = (process.env.LAB_ALLOWED_ORIGINS ?? process.env.BLOG_ORIGIN ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

let activeJobs = 0;
const activeClientJobs = new Set<string>();

export type CorsHeaders = Readonly<Record<string, string>>;
export type PistonTarget = "public" | "grading";

export type JsonBodyResult =
  | Readonly<{ readonly ok: true; readonly value: unknown }>
  | Readonly<{
      readonly ok: false;
      readonly status: 400 | 408 | 413;
      readonly error: "invalid JSON body" | "request body timeout" | "request body too large";
    }>;

type PistonBackendError = Readonly<{
  readonly kind: "backend_error";
  readonly message: string;
  readonly detail?: string;
}>;

type PistonExecution = Readonly<{ readonly kind: "success"; readonly result: unknown }> | PistonBackendError;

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

export async function withExecutionBoundary(
  request: NextRequest,
  operation: (cors: CorsHeaders, client: string) => Promise<NextResponse>
): Promise<NextResponse> {
  if (!isOriginAllowed(request)) {
    return NextResponse.json(
      {
        error: "origin_not_allowed",
        message: "This origin may not use the execution API.",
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

export async function withExecutionSlot(
  cors: CorsHeaders,
  client: string,
  operation: () => Promise<NextResponse>
): Promise<NextResponse> {
  if (activeClientJobs.has(client)) {
    return NextResponse.json(
      {
        error: "client_busy",
        message: "This client already has an active job. Retry in a moment.",
      },
      { status: 503, headers: { ...cors, "Retry-After": "5" } }
    );
  }

  if (activeJobs >= MAX_CONCURRENT_JOBS) {
    return NextResponse.json(
      {
        error: "server_busy",
        message: `Too many concurrent jobs (${MAX_CONCURRENT_JOBS} slots busy). Retry in a moment.`,
      },
      { status: 503, headers: { ...cors, "Retry-After": "5" } }
    );
  }

  activeJobs++;
  activeClientJobs.add(client);
  try {
    return await operation();
  } finally {
    activeJobs--;
    activeClientJobs.delete(client);
  }
}

export async function executePiston(
  target: PistonTarget,
  { language, files, stdin, toolchain }: Readonly<{
    readonly language: string;
    readonly files: readonly LabFile[];
    readonly stdin: string;
    readonly toolchain?: LabToolchain;
  }>
): Promise<PistonExecution> {
  const pistonUrl = PISTON_URLS[target];
  if (!pistonUrl) {
    return { kind: "backend_error", message: `Piston ${target} endpoint is not configured.` };
  }

  let response: Response;
  try {
    response = await fetch(`${pistonUrl}/api/v2/execute`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        language,
        version: "*",
        files,
        stdin,
        ...pistonMemoryLimits(language, toolchain),
      }),
      signal: AbortSignal.timeout(PISTON_FETCH_TIMEOUT_MS),
    });
  } catch (error) {
    return { kind: "backend_error", message: `Piston unreachable: ${String(error)}` };
  }

  if (!response.ok) {
    try {
      return {
        kind: "backend_error",
        message: `Piston error (${response.status})`,
        detail: (await response.text()).slice(0, 500),
      };
    } catch {
      return { kind: "backend_error", message: `Piston error (${response.status})` };
    }
  }

  try {
    const result: unknown = await response.json();
    return { kind: "success", result };
  } catch {
    return { kind: "backend_error", message: "Piston returned malformed JSON." };
  }
}

export function pistonErrorResponse(error: PistonBackendError, cors: CorsHeaders): NextResponse {
  return NextResponse.json(
    {
      error: "execution_backend_error",
      message: error.message,
      ...(error.detail === undefined ? {} : { detail: error.detail }),
    },
    { status: 502, headers: cors }
  );
}

export function pistonResultParts(result: unknown): Readonly<{ readonly compile: unknown; readonly run: unknown }> {
  if (typeof result !== "object" || result === null) {
    return { compile: null, run: null };
  }
  return {
    compile: "compile" in result ? result.compile ?? null : null,
    run: "run" in result ? result.run ?? null : null,
  };
}
