import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { readJsonBody, withGradeBoundary } from "@/lib/practice-api";
import { ObservationRequestSchema } from "@/lib/practice-observation";
import { compareObservations } from "@/lib/practice-observation-server";

export { OPTIONS } from "@/lib/practice-api";

export async function POST(request: NextRequest): Promise<NextResponse> {
  return withGradeBoundary(request, async (cors) => {
    const body = await readJsonBody(request);
    if (!body.ok)
      return NextResponse.json({ error: body.error }, { status: body.status, headers: cors });
    const parsed = ObservationRequestSchema.safeParse(body.value);
    if (!parsed.success)
      return NextResponse.json({ error: "invalid observation trace" }, { status: 400, headers: cors });
    const verdict = compareObservations(parsed.data);
    return NextResponse.json(verdict.body, { status: verdict.status, headers: cors });
  });
}
