export function stopManagedChildren(children, abrupt) {
  return Promise.all([...children].map((child) => {
    if (child.exitCode !== null || child.signalCode !== null) return Promise.resolve();
    return new Promise((resolveExit) => {
      const killGroup = (signal) => {
        try {
          process.kill(-child.pid, signal);
        } catch (error) {
          if (error.code !== "ESRCH") throw error;
        }
      };
      const timer = setTimeout(() => killGroup("SIGKILL"), 5_000);
      child.once("exit", () => {
        clearTimeout(timer);
        resolveExit();
      });
      killGroup(abrupt ? "SIGKILL" : "SIGTERM");
    });
  }));
}
