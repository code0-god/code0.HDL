// One JVM per iframe. Only the owning same-origin parent may start this job.
window.addEventListener("message", async (event) => {
  if (event.source !== parent || event.origin !== location.origin || event.data?.type !== "start") return;
  const { id, request, manifest } = event.data;
  const root = "/files/jobs/" + id;
  const prefix = "/app/chisel-runtime/" + manifest.setHash + "/";
  const cp = [prefix + "bootstrap.jar", ...manifest.assets
    .filter(({ name }) => name !== "bootstrap.jar").map(({ name }) => prefix + name)].join(":");
  const plugin = manifest.assets.find(({ name }) => name.startsWith("chisel-plugin_")).name;
  const send = (type, data) => parent.postMessage({ chisel: id, type, ...data }, location.origin);
  const phase = (value) => send("phase", { phase: value });
  const read = async (path, limit = 1024 * 1024) => {
    const blob = await cjFileBlob(path);
    if (!blob) return "";
    if (blob.size > limit) throw new RangeError("Browser output limit");
    return blob.text();
  };
  let result = { stdout: "", stderr: "", compileStderr: "", vcd: null, failed: true };
  let prepared = false;
  try {
    phase("init");
    await cheerpjInit({ version: 17, status: "none", enableDebug: true, javaProperties: ["user.home=/files"] });
    phase("prepare");
    if (await cheerpjRunMain("Launcher", cp, root, "prepare") !== 0) throw new Error("Prepare failed");
    prepared = true;
    for (const file of request.files) cheerpOSAddStringFile("/str/" + file.name, file.content);
    phase("compile");
    const compileExit = await cheerpjRunMain("Launcher", cp, root, "compile",
      "-classpath", cp, "-Xplugin:" + prefix + plugin, ...request.flags,
      "-d", root + "/classes", ...request.scalaFiles.map((name) => "/str/" + name));
    result.stdout = await read(root + "/compile-stdout.txt");
    result.compileStderr = await read(root + "/compile-stderr.txt");
    const compileStatus = await read(root + "/compile-status.txt");
    if (compileExit !== 0 || !/^[01]\n$/.test(compileStatus)) throw new Error("Compiler did not finish");
    if (compileStatus === "0\n") {
      phase("run");
      const runExit = await cheerpjRunMain("Launcher", cp + ":" + root + "/classes", root, "run");
      result.stdout += await read(root + "/run-stdout.txt");
      result.stderr = await read(root + "/run-stderr.txt");
      const runStatus = await read(root + "/run-status.txt");
      if (runExit !== 0 || !/^[01]\n$/.test(runStatus)) throw new Error("Simulation did not finish");
      result.failed = runStatus !== "0\n";
      if (!result.failed && request.copyFirstVcd &&
          await cheerpjRunMain("Launcher", cp, root, "copy-vcd") !== 0) throw new Error("VCD copy failed");
      const vcd = await read("/files/dump.vcd", 4 * 1024 * 1024);
      if (vcd) {
        const bytes = new TextEncoder().encode(vcd);
        let binary = "";
        for (let offset = 0; offset < bytes.length; offset += 8192)
          binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
        result.vcd = btoa(binary);
      }
    }
  } catch (error) {
    result = {
      ...result, failed: true, failure: error instanceof RangeError ? "output-limit" : "engine-error",
      message: error instanceof Error ? error.message : String(error),
    };
  }
  if (prepared) {
    phase("cleanup");
    try {
      if (await cheerpjRunMain("Launcher", cp, root, "cleanup") !== 0) throw new Error("Cleanup failed");
    } catch (error) {
      result = { ...result, failed: true, failure: "engine-error",
        message: error instanceof Error ? error.message : String(error) };
    }
  }
  send("result", { result });
}, { once: true });
