import { readFileSync } from "fs";
import { join } from "path";
import { NextResponse } from "next/server";

/**
 * Which commit this build was made from, as infra/deploy/deploy.sh records it
 * into the dist directory before the build goes live. Read per request, so the
 * answer is about the files actually serving. `null` means the build was not
 * made by the deploy script (a local dev server, a test build).
 *
 * This is what scripts/smoke-live.mjs compares against the commit a deploy
 * intended to put up; `git rev-parse HEAD` on the caller's side says nothing
 * about the remote.
 */
export const dynamic = "force-dynamic";

export function GET(): NextResponse {
  let deployed: string | null = null;
  try {
    deployed = readFileSync(join(process.cwd(), process.env.NEXT_DIST_DIR ?? ".next", "DEPLOYED_SHA"), "utf-8").trim() || null;
  } catch (error) {
    if (!(error instanceof Error)) throw error;
  }
  return NextResponse.json({ deployed }, { headers: { "Cache-Control": "no-store" } });
}
