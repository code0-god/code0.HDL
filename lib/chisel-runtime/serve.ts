import { open, readFile } from "node:fs/promises";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { z } from "zod";

const manifestSchema = z.object({
  setHash: z.string().regex(/^[a-f0-9]{64}$/),
  assets: z.array(z.object({
    name: z.string().regex(/^[\w.+-]+\.jar$/),
    sha256: z.string().regex(/^[a-f0-9]{64}$/),
    size: z.number().int().positive(),
  })),
});

/** Raw JAR bytes only: CheerpJ seeks ZIP offsets, never encoded offsets. */
export async function serveChiselAsset(request: Request, path: readonly string[]): Promise<Response> {
  const [setHash, name] = path;
  if (path.length !== 2 || !/^[a-f0-9]{64}$/.test(setHash ?? "") || !/^[\w.+-]+\.jar$/.test(name ?? ""))
    return new Response(null, { status: 404 });
  // Provisioned separately, not a Next bundle input. Tracing this external
  // directory would pull the entire checkout (including graders) into output.
  const directory = join(/* turbopackIgnore: true */
    process.env.CHISEL_RUNTIME_DIR ?? join(process.cwd(), ".cache/chisel-runtime"), setHash);
  try {
    const manifest = manifestSchema.parse(JSON.parse(await readFile(/* turbopackIgnore: true */
      join(/* turbopackIgnore: true */ directory, "manifest.json"), "utf8")));
    if (manifest.setHash !== setHash ||
        createHash("sha256").update(JSON.stringify(manifest.assets)).digest("hex") !== setHash)
      return new Response(null, { status: 500 });
    const asset = manifest.assets.find((entry) => entry.name === name);
    if (!asset) return new Response(null, { status: 404 });
    const etag = `"${asset.sha256}"`;
    const headers = new Headers({
      "Content-Type": "application/java-archive",
      // no-transform bypasses Next's compression middleware for raw ZIP offsets.
      "Cache-Control": "public, max-age=31536000, immutable, no-transform",
      "ETag": etag,
      "Accept-Ranges": "bytes",
      "X-Content-Type-Options": "nosniff",
    });
    const matches = request.headers.get("if-none-match")?.split(",").some((value) =>
      value.trim().replace(/^W\//, "") === etag || value.trim() === "*");
    if (matches) return new Response(null, { status: 304, headers });
    let start = 0, end = asset.size - 1, status = 200;
    const range = request.headers.get("range");
    const ifRange = request.headers.get("if-range");
    if (request.method !== "HEAD" && range && (!ifRange || ifRange === etag)) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      // Multiple ranges are deliberately ignored (RFC 9110 permits full 200).
      if (match && (match[1] || match[2])) {
        start = match[1] ? Number(match[1]) : Math.max(0, asset.size - Number(match[2]));
        end = match[1] && match[2] ? Math.min(Number(match[2]), end) : end;
        if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end || start >= asset.size) {
          headers.set("Content-Range", `bytes */${asset.size}`);
          return new Response(null, { status: 416, headers });
        }
        status = 206;
        headers.set("Content-Range", `bytes ${start}-${end}/${asset.size}`);
      }
    }
    headers.set("Content-Length", String(end - start + 1));
    if (request.method === "HEAD") return new Response(null, { status, headers });
    const file = await open(/* turbopackIgnore: true */ join(/* turbopackIgnore: true */ directory, name), "r");
    try {
      const buffer = new Uint8Array(end - start + 1);
      let offset = 0;
      while (offset < buffer.length) {
        const { bytesRead } = await file.read(buffer, offset, buffer.length - offset, start + offset);
        if (!bytesRead) throw new Error("Incomplete Chisel runtime asset");
        offset += bytesRead;
      }
      return new Response(buffer, { status, headers });
    } finally {
      await file.close();
    }
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT")
      return new Response(null, { status: 404 });
    throw error;
  }
}
