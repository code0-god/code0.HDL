import assert from "node:assert/strict";
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SINGLE_HOST_ACK = "I_ACCEPT_SHARED_KERNEL_AND_DOCKER_DAEMON";
const PISTON_IMAGE = "ghcr.io/engineer-man/piston@sha256:2f66b7456189c4d713aa986d98eccd0b6ee16d26c7ec5f21b30e942756fd127a";

function validateTopology(env, dockerValues = {}) {
  const sandbox = mkdtempSync(join(tmpdir(), "code0-hdl-topology-"));
  const docker = join(sandbox, "docker");
  writeFileSync(docker, `#!/bin/sh
case "$*" in
  *code0-hdl-piston-public*) printf '%s\\n' "${dockerValues.public ?? `public-id|true|${PISTON_IMAGE}|127.0.0.1:2001|/srv/public`}" ;;
  *code0-hdl-piston-grading*) printf '%s\\n' "${dockerValues.grading ?? `grading-id|true|${PISTON_IMAGE}|127.0.0.1:2002|/srv/grading`}" ;;
  *) exit 1 ;;
esac
`);
  chmodSync(docker, 0o755);

  const result = spawnSync(
    "/bin/bash",
    ["-c", `. '${join(ROOT, "infra/deploy/executor-topology.sh")}'; validate_executor_topology`],
    {
      encoding: "utf8",
      env: {
        PATH: `${sandbox}:${process.env.PATH}`,
        ...env,
      },
    }
  );
  rmSync(sandbox, { recursive: true, force: true });
  return result;
}

test("deploy installs development dependencies in a production environment", () => {
  const deploy = readFileSync(join(ROOT, "infra/deploy/deploy.sh"), "utf8");
  assert.match(deploy, /npm ci --include=dev/);
});

test("deploy selects Node 22 before invoking the deployment script", () => {
  // Given: the workflow runs on a host with its own default Node installation
  const workflow = parse(readFileSync(join(ROOT, ".github/workflows/deploy.yml"), "utf8"));
  const steps = workflow.jobs.deploy.steps;

  // When: runtime selection and deployment order are inspected
  const setupIndex = steps.findIndex((step) => step.uses?.startsWith("actions/setup-node@"));
  const deployIndex = steps.findIndex((step) => step.run?.includes("/infra/deploy/deploy.sh"));

  // Then: deployment uses the latest Node 22 release instead of the host default
  assert.ok(setupIndex >= 0 && setupIndex < deployIndex);
  assert.equal(steps[setupIndex].with["node-version"], "22");
  assert.equal(steps[setupIndex].with["check-latest"], true);
});

test("deploy isolates test builds from the live Next.js artifact", () => {
  // Given: deployment and build-contract sources
  // When: their test artifact paths are inspected
  const deploy = readFileSync(join(ROOT, "infra/deploy/deploy.sh"), "utf8");
  const nextAppTest = readFileSync(join(ROOT, "tests/lab-next-app.test.mjs"), "utf8");

  // Then: both test passes use a disposable dist directory, never live .next
  assert.match(deploy, /TEST_DIST_NAME="\.next\.test\.\$\$"/);
  assert.match(deploy, /trap cleanup_deploy EXIT/);
  assert.match(deploy, /cp "\$ROOT\/next-env\.d\.ts" "\$NEXT_ENV_BACKUP"/);
  assert.match(deploy, /cp "\$ROOT\/tsconfig\.json" "\$TSCONFIG_BACKUP"/);
  assert.match(deploy, /cp "\$NEXT_ENV_BACKUP" "\$ROOT\/next-env\.d\.ts"/);
  assert.match(deploy, /cp "\$TSCONFIG_BACKUP" "\$ROOT\/tsconfig\.json"/);
  assert.match(
    deploy,
    /env LAB_BASE_URL="\$CANDIDATE_URL" NEXT_DIST_DIR="\$TEST_DIST_NAME" npm test/
  );
  assert.match(nextAppTest, /process\.env\.NEXT_DIST_DIR \?\? '\.next'/);
});

test("deploy smokes the candidate and the live build through their own APIs, not a mock", () => {
  // Given: tests/lab-execute-api.test.mjs talks to a mock Piston and a server it starts itself
  const deploy = readFileSync(join(ROOT, "infra/deploy/deploy.sh"), "utf8");

  // Then: the candidate is smoked after npm test, with grading, against its own origin
  assert.match(deploy, /node scripts\/smoke-live\.mjs --origin "\$CANDIDATE_URL" --sha "\$\(git rev-parse HEAD\)" --grade/);
  assert.ok(deploy.indexOf('progress_run "tests"') < deploy.indexOf('progress_run "live smoke against the candidate"'));
  // and the live build is smoked at its own port, never via a second server
  assert.match(deploy, /node scripts\/smoke-live\.mjs --origin "\$HEALTH_URL" --sha "\$\(git rev-parse HEAD\)" --grade/);
  assert.doesNotMatch(deploy, /node --test tests\/lab-execute-api\.test\.mjs/);
  // and the commit is recorded into the staging build before the candidate starts, so /api/version can report it
  assert.ok(deploy.indexOf('git rev-parse HEAD > "$STAGING/$DEPLOYED_SHA_FILE"') < deploy.indexOf("start_candidate\nrm -rf"));
});

test("deploy keeps the checkout on the commit the live build was made from", () => {
  // Given: the server reads learn/, examples/, practice/, and content/ off the checkout at
  // request time, and deploy.yml resets that checkout before deploy.sh runs
  const deploy = readFileSync(join(ROOT, "infra/deploy/deploy.sh"), "utf8");

  // When: a deploy stops before the swap, or rolls back after it
  // Then: the checkout returns to the commit recorded inside the live build
  assert.match(deploy, /git rev-parse HEAD > "\$STAGING\/\$DEPLOYED_SHA_FILE"/);
  assert.match(deploy, /if \[ "\$status" -ne 0 \] && \[ "\$SWAPPED" -eq 0 \]; then\n\s+restore_live_checkout/);
  assert.match(deploy, /mv "\$PREVIOUS" "\$LIVE"\nrestore_live_checkout/);
  assert.match(deploy, /git status --porcelain --untracked-files=no/);
  // and the tsconfig/next-env backups are put back before the reset so they
  // cannot leave the restored tree dirty
  assert.ok(deploy.indexOf("cleanup_test_build\n    if [") < deploy.indexOf("restore_live_checkout\n    fi"));
});

test("deploy tests the candidate build instead of the active release", () => {
  const deploy = readFileSync(join(ROOT, "infra/deploy/deploy.sh"), "utf8");
  const buildIndex = deploy.indexOf('progress_run "building into $(basename "$STAGING")"');
  const startIndex = deploy.indexOf("start_candidate");
  const testIndex = deploy.indexOf('progress_run "tests"');

  assert.ok(buildIndex >= 0 && buildIndex < startIndex);
  assert.ok(startIndex < testIndex);
  assert.match(
    deploy,
    /NEXT_DIST_DIR="\.next\.staging"[\s\S]*node node_modules\/next\/dist\/bin\/next start/
  );
  assert.match(
    deploy,
    /LAB_BASE_URL="\$CANDIDATE_URL" NEXT_DIST_DIR="\$TEST_DIST_NAME" npm test/
  );
  assert.match(deploy, /trap cleanup_deploy EXIT/);
});

test("the tunnel unit runs cloudflared with a token file", () => {
  const unit = readFileSync(
    join(ROOT, "infra/deploy/code0-hdl-tunnel.service.in"),
    "utf8"
  );
  assert.match(unit, /ExecStart=@CLOUDFLARED@ tunnel --no-autoupdate run/);
  assert.match(unit, /--token-file \/etc\/code0-hdl-cloudflare\.token/);
  assert.doesNotMatch(unit, /@NGROK@|\/etc\/ngrok\.yml/);
});

test("the unit installer renders cloudflared without embedding its token", () => {
  const installer = readFileSync(join(ROOT, "infra/deploy/install-units.sh"), "utf8");
  assert.match(installer, /CLOUDFLARED=.*find_tool cloudflared CLOUDFLARED/);
  assert.match(installer, /s\|@CLOUDFLARED@\|\$CLOUDFLARED\|g/);
  assert.doesNotMatch(installer, /TUNNEL_TOKEN/);
});

test("progress_run reports a failed command instead of waiting forever", () => {
  const log = join(tmpdir(), `code0-hdl-progress-${process.pid}.log`);
  const result = spawnSync(
    "/bin/bash",
    ["-c", `. '${join(ROOT, "infra/piston/progress.sh")}'; progress_run test '${log}' false`],
    { encoding: "utf8", timeout: 3_000 }
  );
  rmSync(log, { force: true });
  rmSync(`${log}.exit`, { force: true });

  assert.equal(result.error, undefined, "progress_run did not return after the command failed");
  assert.equal(result.status, 1);
});

test("single-host production requires an explicit shared-kernel acknowledgement", () => {
  // Given: loopback executor origins without the production acknowledgement
  // When: the deployment topology is validated
  const result = validateTopology({
    PISTON_PUBLIC_URL: "http://127.0.0.1:2001",
    PISTON_GRADING_URL: "http://127.0.0.1:2002",
  });

  // Then: deployment is rejected before container inspection
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /PISTON_ALLOW_SINGLE_HOST_PRODUCTION/);
});

test("single-host production accepts two private role-specific containers", () => {
  // Given: the exact opt-in, loopback origins, private binds, and separate state
  // When: the deployment topology is validated
  const result = validateTopology({
    PISTON_ALLOW_SINGLE_HOST_PRODUCTION: SINGLE_HOST_ACK,
    PISTON_PUBLIC_URL: "http://127.0.0.1:2001",
    PISTON_GRADING_URL: "http://127.0.0.1:2002",
  });

  // Then: normalized role-specific origins are emitted for deploy.sh
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, "http://127.0.0.1:2001\nhttp://127.0.0.1:2002\n");
});

test("single-host production rejects a public executor bound beyond loopback", () => {
  // Given: a public container published on every host interface
  // When: the deployment topology is validated
  const result = validateTopology(
    {
      PISTON_ALLOW_SINGLE_HOST_PRODUCTION: SINGLE_HOST_ACK,
      PISTON_PUBLIC_URL: "http://127.0.0.1:2001",
      PISTON_GRADING_URL: "http://127.0.0.1:2002",
    },
    { public: `public-id|true|${PISTON_IMAGE}|0.0.0.0:2001|/srv/public` }
  );

  // Then: deployment is rejected instead of exposing Piston directly
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /loopback/);
});

test("single-host production rejects shared container identity or state", () => {
  const env = {
    PISTON_ALLOW_SINGLE_HOST_PRODUCTION: SINGLE_HOST_ACK,
    PISTON_PUBLIC_URL: "http://127.0.0.1:2001",
    PISTON_GRADING_URL: "http://127.0.0.1:2002",
  };

  // Given: two role names resolving to one container identity
  // When: the deployment topology is validated
  const sharedContainer = validateTopology(env, {
    public: `same-id|true|${PISTON_IMAGE}|127.0.0.1:2001|/srv/public`,
    grading: `same-id|true|${PISTON_IMAGE}|127.0.0.1:2002|/srv/grading`,
  });

  // Then: identity reuse is rejected
  assert.notEqual(sharedContainer.status, 0);
  assert.match(sharedContainer.stderr, /distinct containers/);

  // Given: distinct containers mounting the same Piston state
  // When: the deployment topology is validated
  const sharedState = validateTopology(env, {
    public: `public-id|true|${PISTON_IMAGE}|127.0.0.1:2001|/srv/shared`,
    grading: `grading-id|true|${PISTON_IMAGE}|127.0.0.1:2002|/srv/shared`,
  });

  // Then: state reuse is rejected
  assert.notEqual(sharedState.status, 0);
  assert.match(sharedState.stderr, /distinct data/);
});

test("single-host production rejects an unpinned executor image", () => {
  // Given: a role container running a mutable image tag
  // When: the deployment topology is validated
  const result = validateTopology(
    {
      PISTON_ALLOW_SINGLE_HOST_PRODUCTION: SINGLE_HOST_ACK,
      PISTON_PUBLIC_URL: "http://127.0.0.1:2001",
      PISTON_GRADING_URL: "http://127.0.0.1:2002",
    },
    { public: "public-id|true|ghcr.io/engineer-man/piston:latest|127.0.0.1:2001|/srv/public" }
  );

  // Then: deployment is rejected before backend requests
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /pinned Piston image/);
});
