import { join, resolve } from "node:path";

const root = resolve(import.meta.dir, "..");
const repository = resolve(root, "../../..");
const page = [
  "<!doctype html><html lang=en><meta charset=utf-8>",
  "<meta name=viewport content='width=device-width, initial-scale=1'>",
  "<title>BSV browser prototype</title>",
  "<h1>BSV browser prototype</h1>",
  "<p>Dedicated Worker: BSC + real STP, then existing Icarus WASM.</p>",
  "<pre style='white-space:pre-wrap;overflow-wrap:anywhere'>Ready for local fixture execution.</pre>",
  "<script type=module src=/client.js></script></html>",
].join("");

export function servePrototype() {
  const requests = [];
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(request) {
      const path = decodeURIComponent(new URL(request.url).pathname);
      requests.push({ method: request.method, path, hasBody: request.body !== null });
      if (request.method !== "GET") return new Response("GET only", { status: 405 });
      if (path === "/") return new Response(page, { headers: { "content-type": "text/html" } });
      let file;
      if (["/worker.js", "/client.js"].includes(path)) file = join(root, "dist", path);
      else if (/^\/assets\/(?:bsc\.wasm|libraries\.json|manifest\.json)$/.test(path)) {
        file = join(root, "dist", path);
      } else if (/^\/iverilog\/(?:ivl|ivlpp|vvp)\.(?:wasm|mjs)$/.test(path)) {
        file = join(repository, "public/wasm/iverilog/11.0-84b4ebe-1", path.slice(10));
      } else return new Response("not found", { status: 404 });
      const data = Bun.file(file);
      if (!await data.exists()) return new Response("missing prototype artifact", { status: 404 });
      const type = path.endsWith(".wasm") ? "application/wasm" :
        /\.(?:m?js)$/.test(path) ? "text/javascript" : "application/json";
      return new Response(data, { headers: { "content-type": type } });
    },
  });
  return { server, requests };
}

if (import.meta.main) {
  const { server } = servePrototype();
  console.log(server.url.href);
}
