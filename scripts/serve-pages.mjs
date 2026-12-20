// Loopback preview only. Resolve extensionless Pages URLs before directory indexes.
import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";

const root = resolve("out");
const types = {
  ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript",
  ".json": "application/json", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml",
  ".wasm": "application/wasm", ".jar": "application/java-archive", ".svg": "image/svg+xml",
  ".woff2": "font/woff2", ".mjs": "text/javascript",
};
const server = createServer((req, res) => {
  if (!["GET", "HEAD"].includes(req.method)) return res.writeHead(405).end();
  let path;
  try {
    path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  } catch {
    return res.writeHead(400).end();
  }
  if (path.includes("\0")) return res.writeHead(400).end();
  const file = [path, `${path}.html`, `${path}/index.html`]
    .map(name => resolve(root, `.${name}`))
    .find(name => name.startsWith(root + sep) && statSync(name, { throwIfNoEntry: false })?.isFile());
  const target = file ?? resolve(root, "404.html");
  const { size } = statSync(target);
  res.statusCode = file ? 200 : 404;
  res.setHeader("Content-Type", types[extname(target)] ?? "application/octet-stream");
  res.setHeader("Accept-Ranges", "bytes");
  const range = file && /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? "");
  let start = 0, end = size - 1;
  if (range && (range[1] || range[2])) {
    start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    if (range[1] && range[2]) end = Math.min(end, Number(range[2]));
    if (start > end) return res.writeHead(416, { "Content-Range": `bytes */${size}` }).end();
    res.statusCode = 206;
    res.setHeader("Content-Range", `bytes ${start}-${end}/${size}`);
  }
  res.setHeader("Content-Length", end - start + 1);
  if (req.method === "HEAD" || !size) return res.end();
  createReadStream(target, { start, end }).on("error", error => res.destroy(error)).pipe(res);
});
statSync(resolve(root, "404.html"));
server.listen(Number(process.env.PORT ?? 3000), "127.0.0.1", () => {
  console.log(`Serving out/ at http://127.0.0.1:${server.address().port}`);
});
