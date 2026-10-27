import { serveChiselAsset } from "@/lib/chisel-runtime/serve";

export const runtime = "nodejs";

export async function GET(request: Request, context: { params: Promise<{ path: string[] }> }) {
  return serveChiselAsset(request, (await context.params).path);
}

export const HEAD = GET;
