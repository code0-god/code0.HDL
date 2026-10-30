import { cpSync, existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { createRenderedLease } from "./rendered-lease.mjs";
import { resolveChromeSingleton } from "./rendered-chrome-cleanup.mjs";
import { resolveChrome } from "./rendered-chrome.mjs";

const ROOT = resolve(import.meta.dirname, "../..");
const TIMEOUT = 30_000;
const SOURCE_ENTRIES = [
  "app", "components", "content", "examples", "learn", "lib", "practice", "public", "vendor",
  "next.config.ts", "package.json", "package-lock.json", "postcss.config.js",
  "tailwind.config.ts", "tsconfig.json", "next-env.d.ts",
];
const ACTIVE = new Set();
let ownerHandlersInstalled = false;

function installOwnerHandlers() {
  if (ownerHandlersInstalled) return;
  ownerHandlersInstalled = true;
  for (const [signal, exitCode] of [["SIGINT", 130], ["SIGTERM", 143]]) {
    process.on(signal, async () => {
      await Promise.all([...ACTIVE].map((harness) => harness.close(signal)));
      process.exit(exitCode);
    });
  }
  if (process.connected) {
    process.once("disconnect", async () => {
      await Promise.all([...ACTIVE].map((harness) => harness.close("outer-disconnect")));
      process.exit(1);
    });
  }
}

class CdpClient {
  constructor(socket, timeoutMs) {
    this.socket = socket;
    this.timeoutMs = timeoutMs;
    this.id = 1;
    this.pending = new Map();
    this.events = new Map();
    socket.addEventListener("message", ({ data }) => {
      const message = JSON.parse(data);
      if (message.id) {
        const pending = this.pending.get(message.id);
        if (!pending) return;
        this.pending.delete(message.id);
        clearTimeout(pending.timer);
        message.error ? pending.reject(new Error(message.error.message)) : pending.resolve(message.result);
        return;
      }
      for (const listener of this.events.get(message.method) ?? []) listener(message);
    });
  }

  send(method, params = {}, sessionId = undefined) {
    const id = this.id++;
    return new Promise((resolveCommand, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP command timed out: ${method}`));
      }, this.timeoutMs);
      this.pending.set(id, { resolve: resolveCommand, reject, timer });
      this.socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    });
  }

  waitForEvent(method, sessionId, trigger) {
    return new Promise((resolveEvent, reject) => {
      const listeners = this.events.get(method) ?? new Set();
      const timer = setTimeout(() => finish(new Error(`CDP event timed out: ${method}`)), this.timeoutMs);
      const listener = (message) => { if (!sessionId || message.sessionId === sessionId) finish(message.params); };
      const finish = (result) => {
        clearTimeout(timer);
        listeners.delete(listener);
        result instanceof Error ? reject(result) : resolveEvent(result);
      };
      listeners.add(listener);
      this.events.set(method, listeners);
      Promise.resolve().then(trigger).catch(finish);
    });
  }

  close() {
    for (const pending of this.pending.values()) {
      clearTimeout(pending.timer);
      pending.reject(new Error("CDP connection closed"));
    }
    this.pending.clear();
    this.socket.close();
  }
}

async function connectCdp(url, timeoutMs) {
  const socket = new WebSocket(url);
  await new Promise((resolveOpen, reject) => {
    const timer = setTimeout(() => reject(new Error("CDP connection timed out")), timeoutMs);
    socket.addEventListener("open", () => { clearTimeout(timer); resolveOpen(); }, { once: true });
    socket.addEventListener("error", () => { clearTimeout(timer); reject(new Error("CDP connection failed")); }, { once: true });
  });
  return new CdpClient(socket, timeoutMs);
}

function copyWorkspace(workspace) {
  for (const entry of SOURCE_ENTRIES) {
    const source = join(ROOT, entry);
    if (existsSync(source)) cpSync(source, join(workspace, entry), { recursive: true, preserveTimestamps: true });
  }
  symlinkSync(resolve(ROOT, "node_modules"), join(workspace, "node_modules"), "dir");
  const configPath = join(workspace, "next.config.ts");
  const config = readFileSync(configPath, "utf8");
  writeFileSync(configPath, config.replace("const nextConfig: NextConfig = {", "const nextConfig: NextConfig = {\n  turbopack: { root: '/' },"));
}

export function createRenderedNext(name, options = {}) {
  const timeoutMs = options.timeoutMs ?? TIMEOUT;
  const state = { id: `${name}-${process.pid}-${crypto.randomUUID()}`, origin: null, port: null, workspace: null, profile: null, cache: null };
  let lease;
  let cdp;
  let sessionId;
  let closing;

  const api = {
    state,
    async start() {
      installOwnerHandlers();
      ACTIVE.add(api);
      try {
        const created = await createRenderedLease(name, state.id, { timeoutMs, receipt: options.watchdogReceipt });
        lease = created.lease;
        Object.assign(state, created.paths, { watchdogPid: created.watchdogPid, processPids: lease.processPids });
        // Decided before any work is done, so a missing or wrong browser fails
        // here, naming the cause, instead of after a workspace copy and a dev
        // server start.
        const chrome = resolveChrome({ option: options.chromePath });
        state.chrome = chrome;
        if (options.origin) {
          state.origin = new URL(options.origin).origin;
          state.port = Number(new URL(state.origin).port) || null;
        } else {
          copyWorkspace(state.workspace);
          const next = resolve(ROOT, "node_modules/next/dist/bin/next");
          const nextReady = await lease.launch(
            "next", process.execPath, [next, "dev", state.workspace, "-H", "127.0.0.1", "-p", "0"],
            { cwd: state.workspace, env: { ...process.env, NEXT_DIST_DIR: state.cache,
              CHISEL_RUNTIME_DIR: process.env.CHISEL_RUNTIME_DIR ?? resolve(ROOT, ".cache/chisel-runtime") } },
            /http:\/\/127\.0\.0\.1:(\d+)[\s\S]*Ready in/, "Next dev server",
          );
          state.port = Number(nextReady.match[1]);
          state.origin = `http://127.0.0.1:${state.port}`;
        }
        const chromeReady = await lease.launch(
          "chrome", chrome.path,
          ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${state.profile}`, "--no-first-run", "--disable-default-apps", "about:blank"],
          { cwd: state.workspace, env: process.env },
          /DevTools listening on (ws:\/\/[^\s]+)/, "Chrome",
        );
        const devtools = chromeReady.match;
        const chromeSingleton = resolveChromeSingleton(state.profile);
        await lease.ownChromeSingleton(state.profile, chromeSingleton.target.directory.path, chromeReady.pid);
        state.chromeSingleton = chromeSingleton.target.directory.path;
        cdp = await connectCdp(devtools[1], timeoutMs);
        const target = await cdp.send("Target.createTarget", { url: "about:blank" });
        sessionId = (await cdp.send("Target.attachToTarget", { targetId: target.targetId, flatten: true })).sessionId;
        for (const domain of ["Runtime", "Page", "Network"]) await cdp.send(`${domain}.enable`, {}, sessionId);
        return api;
      } catch (error) {
        await api.close();
        throw error;
      }
    },
    send(method, params = {}) { return cdp.send(method, params, sessionId); },
    async evaluate(expression) {
      const result = await api.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? "browser evaluation failed");
      return result.result.value;
    },
    waitFor(expression, waitMs = 20_000) {
      return api.evaluate(`new Promise((resolve, reject) => {
        const read = () => { if (${expression}) { observer.disconnect(); clearTimeout(timer); resolve(true); } };
        const observer = new MutationObserver(read);
        const timer = setTimeout(() => { observer.disconnect(); reject(new Error("state wait timed out")); }, ${waitMs});
        observer.observe(document.documentElement, { attributes: true, childList: true, subtree: true, characterData: true }); read();
      })`);
    },
    async viewport(width, height = 900) {
      await api.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    },
    async navigate(path, { width = 375, height = 900, locale, ready } = {}) {
      await api.viewport(width, height);
      if (locale) await api.send("Network.setCookie", { name: "locale", value: locale, url: state.origin });
      await cdp.waitForEvent("Page.loadEventFired", sessionId, () => api.send("Page.navigate", { url: `${state.origin}${path}` }));
      if (ready) await api.waitFor(ready);
    },
    async key(key) {
      await api.send("Input.dispatchKeyEvent", { type: "keyDown", key, code: key });
      await api.send("Input.dispatchKeyEvent", { type: "keyUp", key, code: key });
    },
    async mouse(params) { await api.send("Input.dispatchMouseEvent", params); },
    async accessibleName(selector, role) {
      const node = await api.send("Runtime.evaluate", { expression: `document.querySelector(${JSON.stringify(selector)})` });
      const tree = await api.send("Accessibility.getPartialAXTree", { objectId: node.result.objectId, fetchRelatives: false });
      return tree.nodes.find((item) => !role || item.role?.value === role)?.name?.value ?? "";
    },
    async screenshot(path) {
      const image = await api.send("Page.captureScreenshot", { format: "png", fromSurface: true });
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, Buffer.from(image.data, "base64"));
    },
    close(reason = "normal") {
      if (closing) return closing;
      closing = (async () => {
        ACTIVE.delete(api);
        cdp?.close();
        cdp = undefined;
        if (lease) await lease.close(reason);
        lease = undefined;
      })();
      return closing;
    },
  };
  return api;
}

export function renderedArtifactsExist(state) {
  return [state.workspace, state.profile, state.cache, state.chromeSingleton].some((path) => path && existsSync(path));
}
