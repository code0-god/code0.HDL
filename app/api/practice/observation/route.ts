import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { LANGUAGES } from "@/lib/i18n";
import { loadObservationPlan } from "@/lib/practice-observation-server";

export function GET(request: NextRequest): NextResponse {
  const language = z.enum(LANGUAGES).safeParse(request.nextUrl.searchParams.get("language"));
  const id = request.nextUrl.searchParams.get("problemId");
  if (!language.success || !id)
    return NextResponse.json({ error: "invalid grade request" }, { status: 400 });
  const plan = loadObservationPlan(language.data, id);
  return plan ? NextResponse.json(plan) :
    NextResponse.json({ error: "unknown practice problem" }, { status: 404 });
}
