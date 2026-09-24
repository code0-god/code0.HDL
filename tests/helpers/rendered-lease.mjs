import { spawn } from "node:child_process";
import { once } from "node:events";

const WATCHDOG = new URL("./rendered-watchdog.mjs", import.meta.url);
const TIMEOUT = 30_000;

class RenderedLease {
  constructor(child, timeoutMs) {
    this.child = child;
    this.timeoutMs = timeoutMs;
    this.requestId = 1;
    this.correlationId = 1;
    this.pending = new Map();
    this.settledCorrelations = new Set();
    this.protocolErrors = [];
    this.correlationTokens = [];
    this.outputListeners = new Set();
    this.exitListeners = new Set();
    this.registrationListeners = new Set();
    this.exits = [];
    this.processPids = [];
    child.on("message", (message) => {
      if (message && typeof message === "object" && Object.hasOwn(message, "ok")) {
        if (!Object.hasOwn(message, "correlationToken")) {
          this.protocolErrors.push({ code: "MISSING_CORRELATION" });
          return;
        }
        const correlationToken = message.correlationToken;
        const pending = this.pending.get(correlationToken);
        if (!pending) {
          const code = this.settledCorrelations.has(correlationToken) ? "DUPLICATE_RESPONSE" : "UNKNOWN_CORRELATION";
          this.protocolErrors.push({ code, correlationToken });
          return;
        }
        this.pending.delete(correlationToken);
        this.settledCorrelations.add(correlationToken);
        clearTimeout(pending.timer);
        if (message.ok) pending.resolve(message.value);
        else {
          const error = new Error(message.error.message);
          if (message.error.code) error.code = message.error.code;
          pending.reject(error);
        }
        return;
      }
      if (message.type === "registered") {
        if (message.pid !== undefined) this.processPids.push(message.pid);
        for (const listener of this.registrationListeners) listener(message);
      }
      if (message.type === "output") {
        for (const listener of this.outputListeners) listener(message);
      }
      if (message.type === "exit") {
        this.exits.push(message);
        for (const listener of this.exitListeners) listener(message);
      }
    });
    const rejectPending = (error) => {
      for (const [correlationToken, pending] of this.pending) {
        clearTimeout(pending.timer);
        this.settledCorrelations.add(correlationToken);
        pending.reject(error);
      }
      this.pending.clear();
    };
    child.once("error", rejectPending);
    child.once("disconnect", () => rejectPending(Object.assign(new Error("watchdog IPC disconnected"), { code: "WATCHDOG_DISCONNECTED" })));
  }

  request(type, fields = {}) {
    return this.requestWithId(this.requestId++, type, fields);
  }

  requestWithId(requestId, type, fields = {}) {
    const correlationToken = `${process.pid}:${this.correlationId++}:${crypto.randomUUID()}`;
    this.correlationTokens.push(correlationToken);
    return new Promise((resolveRequest, reject) => {
      const pending = { resolve: resolveRequest, reject, timer: undefined };
      const remove = () => {
        if (this.pending.get(correlationToken) === pending) this.pending.delete(correlationToken);
      };
      pending.timer = setTimeout(() => {
        remove();
        this.settledCorrelations.add(correlationToken);
        reject(new Error(`watchdog request timed out: ${type}`));
      }, this.timeoutMs);
      this.pending.set(correlationToken, pending);
      this.child.send({ correlationToken, requestId, type, ...fields }, (error) => {
        if (!error || this.pending.get(correlationToken) !== pending) return;
        clearTimeout(pending.timer);
        remove();
        this.settledCorrelations.add(correlationToken);
        reject(error);
      });
    });
  }

  async launch(kind, command, args, options, pattern, label) {
    let output = "";
    let finish;
    const readiness = new Promise((resolveReady, reject) => {
      const timer = setTimeout(() => done(new Error(`${label} readiness timed out\n${output}`)), this.timeoutMs);
      const onOutput = (message) => {
        if (message.kind !== kind) return;
        output += message.data;
        const match = output.match(pattern);
        if (match) done(match);
      };
      const onExit = (message) => {
        if (message.kind === kind) done(new Error(`${label} exited before readiness (${message.code ?? message.signal})\n${output}`));
      };
      const done = (result) => {
        clearTimeout(timer);
        this.outputListeners.delete(onOutput);
        this.exitListeners.delete(onExit);
        result instanceof Error ? reject(result) : resolveReady(result);
      };
      finish = done;
      this.outputListeners.add(onOutput);
      this.exitListeners.add(onExit);
    });
    try {
      const fields = { kind, command, args, cwd: options.cwd, env: options.env, holdRegistration: options.holdRegistration };
      const { pid } = options.requestId === undefined
        ? await this.request("spawn", fields)
        : await this.requestWithId(options.requestId, "spawn", fields);
      return { pid, match: await readiness };
    } catch (error) {
      finish(error);
      await readiness.catch(() => {});
      throw error;
    }
  }

  waitForExit(kind) {
    const existing = this.exits.find((message) => message.kind === kind);
    if (existing) return Promise.resolve(existing);
    return new Promise((resolveExit, reject) => {
      const timer = setTimeout(() => finish(new Error(`watchdog exit timed out: ${kind}`)), this.timeoutMs);
      const listener = (message) => { if (message.kind === kind) finish(message); };
      const finish = (result) => {
        clearTimeout(timer);
        this.exitListeners.delete(listener);
        result instanceof Error ? reject(result) : resolveExit(result);
      };
      this.exitListeners.add(listener);
    });
  }

  waitForRegistrations(count) {
    if (this.processPids.length >= count) return Promise.resolve([...this.processPids]);
    return new Promise((resolveRegistrations, reject) => {
      const timer = setTimeout(() => finish(new Error(`watchdog registration timed out: ${count}`)), this.timeoutMs);
      const listener = () => { if (this.processPids.length >= count) finish([...this.processPids]); };
      const finish = (result) => {
        clearTimeout(timer);
        this.registrationListeners.delete(listener);
        result instanceof Error ? reject(result) : resolveRegistrations(result);
      };
      this.registrationListeners.add(listener);
    });
  }

  ownChromeSingleton(profile, target, ownerPid) {
    return this.request("ownChromeSingleton", { profile, target, ownerPid });
  }

  beginCleanup(reason = "normal") {
    if (!this.beginning) this.beginning = this.request("beginCleanup", { reason });
    return this.beginning;
  }

  finishCleanup() {
    if (this.finished) return this.finished;
    this.finished = (async () => {
      const exited = once(this.child, "exit");
      const result = await this.request("finishCleanup");
      await exited;
      if (!result.clean) throw new Error("watchdog cleanup incomplete");
      return result;
    })();
    return this.finished;
  }

  close(reason = "normal") {
    if (!this.closing) this.closing = this.beginCleanup(reason).then(() => this.finishCleanup());
    return this.closing;
  }
}

export async function createRenderedLease(name, id, options = {}) {
  const child = spawn(process.execPath, [WATCHDOG.pathname], {
    detached: true,
    stdio: ["ignore", "inherit", "inherit", "ipc"],
  });
  const lease = new RenderedLease(child, options.timeoutMs ?? TIMEOUT);
  try {
    const paths = await lease.request("init", { name, id, receipt: options.receipt });
    return { lease, paths, watchdogPid: child.pid };
  } catch (error) {
    const exited = once(child, "exit");
    child.disconnect();
    await exited;
    throw error;
  }
}
