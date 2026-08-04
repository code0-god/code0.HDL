import { NextRequest, NextResponse } from "next/server";
import { resolveLanguage, validateFiles, LIMITS } from "@/lib/lab/runtimes";
import { rateLimit, clientIp } from "@/lib/lab/rateLimit";

const PISTON_URL = process.env.PISTON_URL ?? "http://localhost:2000";

/**
 * Mirrors PISTON_MAX_CONCURRENT_JOBS in infra/piston/docker-compose.yml. Past
 * this point the route rejects instead of queueing, so a saturated backend
 * answers immediately rather than parking the caller on a hung request.
 */
const MAX_CONCURRENT_JOBS = Number(process.env.PISTON_MAX_CONCURRENT_JOBS ?? 4);

/**
 * Extra origins allowed to call this API cross-origin (the blog). Same-origin
 * callers — the docs pages this server also serves — are always allowed.
 */
function getAllowedOrigins(): string[] {
  return (process.env.LAB_ALLOWED_ORIGINS ?? process.env.BLOG_ORIGIN ?? "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
}

const ALLOWED_ORIGINS = getAllowedOrigins();

/**
 * Ceiling for one proxied job. Above Piston's own compile (60s) + run (30s)
 * walls so Piston's timeout signal wins and reaches the caller as output.
 */
const PISTON_FETCH_TIMEOUT_MS = 120_000;

let activeJobs = 0;

function isOriginAllowed(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  let host: string;
  try {
    host = new URL(origin).host;
  } catch {
    return false;
  }
  if (host === req.headers.get("host")) return true; // self
  return ALLOWED_ORIGINS.includes(origin);
}

function corsHeaders(req: NextRequest): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": req.headers.get("origin") ?? "",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    Vary: "Origin",
  };
}

export async function OPTIONS(request: NextRequest) {
  if (!isOriginAllowed(request)) {
    return NextResponse.json({ error: "origin_not_allowed" }, { status: 403 });
  }
  return new NextResponse(null, { status: 200, headers: corsHeaders(request) });
}

export async function POST(request: NextRequest) {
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

  // Origin gating decides *which sites* may call in; this decides how hard any
  // one caller may lean on the shared slots. An allowed origin is still an
  // anonymous public page, so both are needed.
  const limit = rateLimit(clientIp(request));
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

  if (activeJobs >= MAX_CONCURRENT_JOBS) {
    return NextResponse.json(
      {
        error: "server_busy",
        message: `Too many concurrent jobs (${MAX_CONCURRENT_JOBS} slots busy). Retry in a moment.`,
      },
      { status: 503, headers: { ...cors, "Retry-After": "5" } }
    );
  }

  // Slot is held for the whole request, not just the Piston call, so the count
  // reflects requests actually in flight against the backend.
  activeJobs++;
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "invalid JSON body" }, { status: 400, headers: cors });
    }

    const language = resolveLanguage(String(body.language ?? ""));
    if (!language) {
      return NextResponse.json(
        { error: `unsupported language: ${String(body.language ?? "")}` },
        { status: 400, headers: cors }
      );
    }

    const filesError = validateFiles(body.files);
    if (filesError) {
      return NextResponse.json({ error: filesError }, { status: 400, headers: cors });
    }

    const stdin = typeof body.stdin === "string" ? body.stdin : "";
    if (stdin.length > LIMITS.maxStdinBytes) {
      return NextResponse.json({ error: "stdin too large" }, { status: 400, headers: cors });
    }

    let pistonResponse: Response;
    try {
      pistonResponse = await fetch(`${PISTON_URL}/api/v2/execute`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language, version: "*", files: body.files, stdin }),
        signal: AbortSignal.timeout(PISTON_FETCH_TIMEOUT_MS),
      });
    } catch (e) {
      return NextResponse.json(
        {
          error: "execution_backend_error",
          message: `Piston unreachable: ${String(e)}`,
        },
        { status: 502, headers: cors }
      );
    }

    if (!pistonResponse.ok) {
      const detail = await pistonResponse.text();
      return NextResponse.json(
        {
          error: "execution_backend_error",
          message: `Piston error (${pistonResponse.status})`,
          detail: detail.slice(0, 500),
        },
        { status: 502, headers: cors }
      );
    }

    const result = await pistonResponse.json();
    return NextResponse.json(
      { language, compile: result.compile ?? null, run: result.run ?? null },
      { headers: cors }
    );
  } finally {
    activeJobs--;
  }
}
