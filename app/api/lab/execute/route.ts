import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  executePiston,
  pistonErrorResponse,
  pistonResultParts,
  readJsonBody,
  withExecutionBoundary,
  withExecutionSlot,
} from "@/lib/lab/server";
import {
  LIMITS,
  isLabToolchain,
  resolveLanguage,
  toolchainForRuntime,
  utf8ByteLength,
  validateFiles,
} from "@/lib/lab/runtimes";
import { usesBrowserExecution } from "@/lib/lab/execution";

export { OPTIONS } from "@/lib/lab/server";

export async function POST(request: NextRequest): Promise<NextResponse> {
  return withExecutionBoundary(request, async (cors, client) => {
    const bodyResult = await readJsonBody(request);
    if (!bodyResult.ok) {
      return NextResponse.json({ error: bodyResult.error }, { status: bodyResult.status, headers: cors });
    }

    const body = bodyResult.value;
    if (typeof body !== "object" || body === null) {
      return NextResponse.json({ error: "invalid JSON body" }, { status: 400, headers: cors });
    }

    const requestedLanguage = "language" in body ? body.language : undefined;
    if (typeof requestedLanguage !== "string") {
      return NextResponse.json({ error: "unsupported language: " }, { status: 400, headers: cors });
    }
    const language = resolveLanguage(requestedLanguage);
    if (!language) {
      return NextResponse.json(
        { error: `unsupported language: ${requestedLanguage}` },
        { status: 400, headers: cors }
      );
    }

    const requestedToolchain = "toolchain" in body ? body.toolchain : undefined;
    if (language === "lab" && requestedToolchain !== undefined && !isLabToolchain(requestedToolchain)) {
      return NextResponse.json({ error: "unsupported lab toolchain" }, { status: 400, headers: cors });
    }
    const toolchain = language === "lab" && isLabToolchain(requestedToolchain)
      ? requestedToolchain
      : undefined;

    const filesResult = validateFiles("files" in body ? body.files : undefined);
    if (!filesResult.ok) {
      return NextResponse.json({ error: filesResult.error }, { status: 400, headers: cors });
    }

    const bodyStdin = "stdin" in body ? body.stdin : undefined;
    const stdin = typeof bodyStdin === "string" ? bodyStdin : "";
    if (utf8ByteLength(stdin) > LIMITS.maxStdinBytes) {
      return NextResponse.json({ error: "stdin too large" }, { status: 400, headers: cors });
    }

    if (usesBrowserExecution(toolchain ?? toolchainForRuntime(language))) {
      return NextResponse.json(
        { error: "browser_execution_required" }, { status: 400, headers: cors },
      );
    }

    return withExecutionSlot(cors, client, async () => {
      const execution = await executePiston("public", {
        language,
        files: filesResult.files,
        stdin,
        toolchain,
      });
      if (execution.kind === "backend_error") return pistonErrorResponse(execution, cors);

      const result = pistonResultParts(execution.result);
      return NextResponse.json({ language, compile: result.compile, run: result.run }, { headers: cors });
    });
  });
}
