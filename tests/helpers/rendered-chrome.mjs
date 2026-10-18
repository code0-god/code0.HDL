import { accessSync, constants, statSync } from "node:fs";
import { delimiter, isAbsolute, join } from "node:path";

/**
 * Which Chrome the rendered suites launch, decided in one place and in one
 * order: the test's own option, then the CODE0_CHROME environment variable,
 * then the places the supported platforms install a browser. The first two
 * are explicit, so a wrong value there fails naming the value rather than
 * falling through to a different browser than the one asked for.
 */
export const CHROME_ENV = "CODE0_CHROME";

const PLATFORM_CANDIDATES = {
  darwin: [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
  ],
  linux: ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser"],
};

const INSTALL_HINTS = {
  darwin: "install Google Chrome, or point CODE0_CHROME at a Chromium binary",
  linux: "install google-chrome-stable or chromium (GitHub's ubuntu runners ship google-chrome), or point CODE0_CHROME at a Chromium binary",
};

export class ChromeResolutionError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "ChromeResolutionError";
    this.code = code;
  }
}

function executable(path) {
  try {
    accessSync(path, constants.X_OK);
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

function onPath(name, pathValue) {
  for (const directory of pathValue.split(delimiter).filter(Boolean)) {
    const candidate = join(directory, name);
    if (executable(candidate)) return candidate;
  }
  return null;
}

/**
 * Returns `{ path, source }` where `source` says which rule chose it:
 * `option`, `env`, or `platform`. Throws a ChromeResolutionError with code
 * CHROME_NOT_EXECUTABLE when an explicit choice is not an executable file, and
 * CHROME_NOT_FOUND when the platform defaults yield nothing.
 */
export function resolveChrome({ option, env = process.env, platform = process.platform } = {}) {
  const pathValue = env.PATH ?? "";
  for (const [source, value, label] of [
    ["option", option, "the chromePath test option"],
    ["env", env[CHROME_ENV], `the ${CHROME_ENV} environment variable`],
  ]) {
    if (value === undefined || value === "") continue;
    const resolved = isAbsolute(value) ? (executable(value) ? value : null) : onPath(value, pathValue);
    if (!resolved) {
      throw new ChromeResolutionError(
        "CHROME_NOT_EXECUTABLE",
        `${label} names "${value}", which is not an executable file${isAbsolute(value) ? "" : " on PATH"} (platform ${platform}). Fix the value; no other browser is substituted for an explicit one.`
      );
    }
    return { path: resolved, source };
  }
  const candidates = PLATFORM_CANDIDATES[platform] ?? [];
  for (const candidate of candidates) {
    const resolved = isAbsolute(candidate) ? (executable(candidate) ? candidate : null) : onPath(candidate, pathValue);
    if (resolved) return { path: resolved, source: "platform" };
  }
  throw new ChromeResolutionError(
    "CHROME_NOT_FOUND",
    `No Chrome found for platform ${platform}. Tried: ${candidates.length ? candidates.join(", ") : "(no defaults for this platform)"}. ` +
      `${INSTALL_HINTS[platform] ?? `set ${CHROME_ENV} to a Chromium binary`}. The rendered suites do not skip when the browser is missing.`
  );
}
