import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { allChapters, DEFAULT_LOCALE } from './lab-helpers.mjs'

// Test that Next.js app structure is properly scaffolded
test('Next.js layout.tsx exists', () => {
  const layoutPath = join(process.cwd(), 'app', 'layout.tsx')
  const content = readFileSync(layoutPath, 'utf-8')
  assert(content.includes('code0.HDL'))
  assert(content.includes('RootLayout'))
})

test('Next.js page.tsx exists', () => {
  const pagePath = join(process.cwd(), 'app', 'page.tsx')
  const content = readFileSync(pagePath, 'utf-8')
  // The home page reads the tree off disk now, so the language names are not
  // typed into it; what it must still do is link into the textbook, through the
  // course cards that read the chapter inventory.
  assert(content.includes('DEFAULT_LOCALE'))
  assert(content.includes('CourseCards'))
  const cards = readFileSync(join(process.cwd(), 'components', 'docs', 'CourseCards.tsx'), 'utf-8')
  assert(cards.includes('chaptersFor'))

  // The languages live in lib/i18n.ts, which the nav, the home page and the
  // route all read. Asserting on literals in the page would only prove where
  // somebody last typed them.
  const i18n = readFileSync(join(process.cwd(), 'lib', 'i18n.ts'), 'utf-8')
  for (const language of ['verilog', 'bsv', 'chisel']) {
    assert(i18n.includes(`"${language}"`), `lib/i18n.ts is missing ${language}`)
  }
})

test('API execute route exists', () => {
  const routePath = join(process.cwd(), 'app', 'api', 'lab', 'execute', 'route.ts')
  const content = readFileSync(routePath, 'utf-8')
  assert(content.includes('withExecutionBoundary'))
  assert(content.includes('withExecutionSlot'))
  assert(content.includes('export async function POST'))
})

test('API enforces origin allowlist', () => {
  const content = readFileSync(join(process.cwd(), 'lib', 'lab', 'server.ts'), 'utf-8')
  assert(content.includes('origin_not_allowed'))
  assert(content.includes('isOriginAllowed'))
})

test('API rejects on saturation', () => {
  const content = readFileSync(join(process.cwd(), 'lib', 'lab', 'server.ts'), 'utf-8')
  assert(content.includes('activeJobs >= MAX_CONCURRENT_JOBS'))
  assert(content.includes('server_busy'))
  assert(content.includes('status: 503'))
})

test('API validates language', () => {
  const routePath = join(process.cwd(), 'app', 'api', 'lab', 'execute', 'route.ts')
  const content = readFileSync(routePath, 'utf-8')
  assert(content.includes('resolveLanguage'))
  assert(content.includes('unsupported language'))
})

test('API has size limits', () => {
  const routePath = join(process.cwd(), 'app', 'api', 'lab', 'execute', 'route.ts')
  const content = readFileSync(routePath, 'utf-8')
  assert(content.includes('LIMITS'))
  assert(content.includes('validateFiles'))
})

test('every chapter has prose the router can serve', () => {
  for (const { course, id } of allChapters()) {
    const path = join(process.cwd(), 'learn', course, id, `${DEFAULT_LOCALE}.mdx`)
    assert(readFileSync(path, 'utf-8').length > 0, `empty or missing ${path}`)
  }
})

test('the chapter route generates its own params', () => {
  const routePath = join(process.cwd(), 'app', 'learn', '[locale]', '[course]', '[chapter]', 'page.tsx')
  const content = readFileSync(routePath, 'utf-8')
  assert(content.includes('generateStaticParams'))
  // Params come from the discovered tree rather than a list typed here, which
  // is what lets a BSV chapter appear without touching the route.
  assert(content.includes('chaptersFor'))
  assert(content.includes('courses()'))
  assert(content.includes('LOCALES'))
})

test('Build completes successfully', async () => {
  // This just tests that npm run build works (run manually with: npm run build)
  // The test scaffold file ensures the build succeeded
  const distDir = process.env.NEXT_DIST_DIR ?? '.next'
  const buildInfo = readFileSync(join(process.cwd(), distDir, 'BUILD_ID'), 'utf-8')
  assert(buildInfo.length > 0)
})

test('deployment start commands bind Next.js to loopback', () => {
  const bootstrap = readFileSync(join(process.cwd(), 'bootstrap.sh'), 'utf-8')
  const service = readFileSync(join(process.cwd(), 'infra', 'deploy', 'code0-hdl.service.in'), 'utf-8')
  const installer = readFileSync(join(process.cwd(), 'infra', 'deploy', 'install-units.sh'), 'utf-8')

  assert.match(bootstrap, /npm start -- -H 127\.0\.0\.1/)
  assert.match(service, /ExecStart=@NPM@ start -- -H 127\.0\.0\.1/)
  assert.doesNotMatch(service, /code0-hdl-piston\.service/)
  assert.doesNotMatch(installer, /render code0-hdl-piston\.service/)
  assert.doesNotMatch(installer, /docker group/)
  assert.equal(existsSync(join(process.cwd(), 'infra', 'deploy', 'code0-hdl-piston.service.in')), false)
})

test('production deployment rejects noncanonical trusted proxy hop counts before network I/O', () => {
  const temporaryDirectory = mkdtempSync(join(tmpdir(), 'code0-hdl-deploy-test-'))
  const environmentFile = join(temporaryDirectory, 'code0-hdl.env')
  const binaryDirectory = join(temporaryDirectory, 'bin')
  const curlMarker = join(temporaryDirectory, 'curl-called')
  const curlPath = join(binaryDirectory, 'curl')
  const systemctlPath = join(binaryDirectory, 'systemctl')
  const dockerPath = join(binaryDirectory, 'docker')

  try {
    mkdirSync(binaryDirectory)
    writeFileSync(curlPath, '#!/usr/bin/env bash\nprintf reached > "$CURL_MARKER"\nexit 1\n')
    writeFileSync(systemctlPath, '#!/usr/bin/env bash\nexit 1\n')
    writeFileSync(dockerPath, '#!/usr/bin/env bash\nexit 1\n')
    chmodSync(curlPath, 0o755)
    chmodSync(systemctlPath, 0o755)
    chmodSync(dockerPath, 0o755)

    for (const hops of ['0', '01', '1.0', '-1', '+1', '1 ', '10x', 'x10', '12 ']) {
      writeFileSync(
        environmentFile,
        `NEXT_PUBLIC_SITE_URL=https://deploy-test.example\nTRUSTED_PROXY_HOPS=${JSON.stringify(hops)}\n`,
      )
      rmSync(curlMarker, { force: true })

      const result = spawnSync('bash', ['infra/deploy/deploy.sh'], {
        cwd: process.cwd(),
        encoding: 'utf-8',
        env: {
          ...process.env,
          PISTON_ALLOW_SINGLE_HOST_PRODUCTION: '',
          PISTON_ALLOW_INSECURE_LOCAL: '',
          CURL_MARKER: curlMarker,
          DEPLOY_ENV_FILE: environmentFile,
          DEPLOY_LOG_DIR: temporaryDirectory,
          PATH: `${binaryDirectory}:${process.env.PATH}`,
        },
      })

      assert.notEqual(result.status, 0, `${hops} unexpectedly passed deployment validation`)
      assert.match(result.stderr, /TRUSTED_PROXY_HOPS must be a positive integer/)
      assert.equal(existsSync(curlMarker), false, `${hops} reached the backend check`)
    }

    for (const hops of ['1', '12']) {
      writeFileSync(
        environmentFile,
        `NEXT_PUBLIC_SITE_URL=https://deploy-test.example\nTRUSTED_PROXY_HOPS=${hops}\nPISTON_PUBLIC_URL=https://piston-public.deploy-test.example\nPISTON_GRADING_URL=https://piston-grading.deploy-test.example\n`,
      )
      rmSync(curlMarker, { force: true })

      const result = spawnSync('bash', ['infra/deploy/deploy.sh'], {
        cwd: process.cwd(),
        encoding: 'utf-8',
        env: {
          ...process.env,
          PISTON_ALLOW_SINGLE_HOST_PRODUCTION: '',
          PISTON_ALLOW_INSECURE_LOCAL: '',
          CURL_MARKER: curlMarker,
          DEPLOY_ENV_FILE: environmentFile,
          DEPLOY_LOG_DIR: temporaryDirectory,
          PATH: `${binaryDirectory}:${process.env.PATH}`,
        },
      })

      assert.notEqual(result.status, 0)
      assert.doesNotMatch(result.stderr, /TRUSTED_PROXY_HOPS must be a positive integer/)
      assert.equal(existsSync(curlMarker), true, `${hops} did not reach the backend check`)
    }
  } finally {
    rmSync(temporaryDirectory, { force: true, recursive: true })
  }
})

test('production deployment validates distinct remote executor origins before backend I/O', () => {
  const temporaryDirectory = mkdtempSync(join(tmpdir(), 'code0-hdl-deploy-test-'))
  const environmentFile = join(temporaryDirectory, 'code0-hdl.env')
  const binaryDirectory = join(temporaryDirectory, 'bin')
  const curlMarker = join(temporaryDirectory, 'curl-called')
  const curlPath = join(binaryDirectory, 'curl')
  const systemctlPath = join(binaryDirectory, 'systemctl')
  const dockerPath = join(binaryDirectory, 'docker')
  const baseEnvironment = {
    NEXT_PUBLIC_SITE_URL: 'https://deploy-test.example',
    TRUSTED_PROXY_HOPS: '1',
    PISTON_PUBLIC_URL: 'https://piston-public.deploy-test.example',
    PISTON_GRADING_URL: 'https://piston-grading.deploy-test.example',
  }

  try {
    mkdirSync(binaryDirectory)
    writeFileSync(curlPath, '#!/usr/bin/env bash\nprintf "%s\\n" "$*" >> "$CURL_MARKER"\ncase "$*" in\n  *http://127.0.0.1:2000/api/v2/runtimes*) [ "${LOCAL_PISTON_API:-}" = 1 ] && exit 0; exit 1 ;;\nesac\nexit 0\n')
    writeFileSync(systemctlPath, '#!/usr/bin/env bash\ncase "${RETIRED_PISTON_SERVICE:-}:$1" in\n  active:is-active|enabled:is-enabled) exit 0 ;;\nesac\nprintf "missing unit\\n" >&2\nexit 1\n')
    writeFileSync(dockerPath, '#!/usr/bin/env bash\nexit 1\n')
    chmodSync(curlPath, 0o755)
    chmodSync(systemctlPath, 0o755)
    chmodSync(dockerPath, 0o755)

    const deploy = (overrides = {}, runtimeEnvironment = {}) => {
      const settings = { ...baseEnvironment, ...overrides }
      writeFileSync(
        environmentFile,
        Object.entries(settings)
          .filter(([, value]) => value !== undefined)
          .map(([name, value]) => `${name}=${JSON.stringify(value)}`)
          .join('\n') + '\n',
      )
      rmSync(curlMarker, { force: true })
      return spawnSync('bash', ['infra/deploy/deploy.sh'], {
        cwd: process.cwd(),
        encoding: 'utf-8',
        env: {
          ...process.env,
          PISTON_ALLOW_SINGLE_HOST_PRODUCTION: '',
          PISTON_ALLOW_INSECURE_LOCAL: '',
          CURL_MARKER: curlMarker,
          DEPLOY_ENV_FILE: environmentFile,
          DEPLOY_LOG_DIR: temporaryDirectory,
          PATH: `${binaryDirectory}:${process.env.PATH}`,
          ...runtimeEnvironment,
        },
      })
    }

    const invalidConfigurations = [
      ['missing public URL', { PISTON_PUBLIC_URL: undefined }, /PISTON_PUBLIC_URL/],
      ['missing grading URL', { PISTON_GRADING_URL: undefined }, /PISTON_GRADING_URL/],
      ['credentials', { PISTON_PUBLIC_URL: 'https://user:pass@piston-public.deploy-test.example' }, /PISTON_PUBLIC_URL/],
      ['path', { PISTON_GRADING_URL: 'https://piston-grading.deploy-test.example/api' }, /PISTON_GRADING_URL/],
      ['query', { PISTON_PUBLIC_URL: 'https://piston-public.deploy-test.example?test=1' }, /PISTON_PUBLIC_URL/],
      ['fragment', { PISTON_GRADING_URL: 'https://piston-grading.deploy-test.example#test' }, /PISTON_GRADING_URL/],
      ['local name', { PISTON_PUBLIC_URL: 'http://localhost:2000' }, /PISTON_PUBLIC_URL/],
      ['loopback IPv4', { PISTON_GRADING_URL: 'http://127.0.0.1:2000' }, /PISTON_GRADING_URL/],
      ['loopback IPv6', { PISTON_PUBLIC_URL: 'http://[::1]:2000' }, /PISTON_PUBLIC_URL/],
      ['equal origins', { PISTON_GRADING_URL: 'https://PISTON-PUBLIC.deploy-test.example' }, /distinct remote origins/],
      ['local opt-in', { PISTON_ALLOW_INSECURE_LOCAL: '1' }, /PISTON_ALLOW_INSECURE_LOCAL/],
    ]

    for (const [name, overrides, expectedError] of invalidConfigurations) {
      const result = deploy(overrides)
      assert.notEqual(result.status, 0, `${name} unexpectedly passed deployment validation`)
      assert.match(result.stderr, expectedError)
      assert.equal(existsSync(curlMarker), false, `${name} reached a backend check`)
    }

    for (const [state, expectedError] of [
      ['active', /retired local Piston service is active/],
      ['enabled', /retired local Piston service is enabled/],
    ]) {
      const result = deploy({}, { RETIRED_PISTON_SERVICE: state })
      assert.notEqual(result.status, 0, `${state} local Piston service passed deployment validation`)
      assert.match(result.stderr, expectedError)
      assert.equal(existsSync(curlMarker), false, `${state} local Piston service reached a backend check`)
    }

    const localApiResult = deploy({}, { LOCAL_PISTON_API: '1' })
    assert.notEqual(localApiResult.status, 0)
    assert.match(localApiResult.stderr, /retired local Piston API answers on http:\/\/127\.0\.0\.1:2000/)
    const localApiCalls = readFileSync(curlMarker, 'utf-8')
    assert.match(localApiCalls, /http:\/\/127\.0\.0\.1:2000\/api\/v2\/runtimes/)
    assert.doesNotMatch(localApiCalls, /piston-(public|grading)\.deploy-test\.example/)

    const result = deploy()
    assert.notEqual(result.status, 0)
    assert.match(result.stderr, /something is serving/)
    assert.doesNotMatch(result.stderr, /missing unit/)
    const calls = readFileSync(curlMarker, 'utf-8')
    assert.match(calls, /https:\/\/piston-public\.deploy-test\.example\/api\/v2\/runtimes/)
    assert.match(calls, /https:\/\/piston-grading\.deploy-test\.example\/api\/v2\/runtimes/)
  } finally {
    rmSync(temporaryDirectory, { force: true, recursive: true })
  }
})

test('executor bundle contains only Piston deployment files', () => {
  const temporaryDirectory = mkdtempSync(join(tmpdir(), 'code0-hdl-executor-bundle-test-'))
  const archivePath = join(temporaryDirectory, 'executor.tar.gz')

  try {
    const result = spawnSync('./infra/deploy/create-executor-bundle.sh', [archivePath], {
      cwd: process.cwd(),
      encoding: 'utf-8',
    })
    assert.equal(result.status, 0, result.stderr)

    const manifestResult = spawnSync('tar', ['-tzf', archivePath], { encoding: 'utf-8' })
    assert.equal(manifestResult.status, 0, manifestResult.stderr)
    const entries = manifestResult.stdout.trim().split('\n').filter(Boolean)
    assert(entries.every((entry) => entry.startsWith('infra/piston/')), manifestResult.stdout)
    assert(entries.includes('infra/piston/bootstrap.sh'))
    assert.doesNotMatch(manifestResult.stdout, /(?:^|\/)practice\//)
    assert.doesNotMatch(manifestResult.stdout, /(?:^|\/)(?:data|\.cache)(?:\/|$)/)
    assert.doesNotMatch(manifestResult.stdout, /TrustedTestbench|PRACTICE_PASS/)

    for (const entry of entries.filter((entry) => !entry.endsWith('/'))) {
      const contentResult = spawnSync('tar', ['-xOzf', archivePath, entry], { encoding: 'utf-8' })
      assert.equal(contentResult.status, 0, contentResult.stderr)
      assert.doesNotMatch(contentResult.stdout, /TrustedTestbench|PRACTICE_PASS|practice\//)
    }

    const overwriteResult = spawnSync('./infra/deploy/create-executor-bundle.sh', [archivePath], {
      cwd: process.cwd(),
      encoding: 'utf-8',
    })
    assert.notEqual(overwriteResult.status, 0)
    assert.match(overwriteResult.stderr, /refusing to overwrite/)

    const missingParentResult = spawnSync('./infra/deploy/create-executor-bundle.sh', [join(temporaryDirectory, 'missing', 'executor.tar.gz')], {
      cwd: process.cwd(),
      encoding: 'utf-8',
    })
    assert.notEqual(missingParentResult.status, 0)
    assert.match(missingParentResult.stderr, /output parent does not exist/)
  } finally {
    rmSync(temporaryDirectory, { force: true, recursive: true })
  }
})

test('package metadata prevents accidental source publication', () => {
  const manifest = JSON.parse(readFileSync(join(process.cwd(), 'package.json'), 'utf-8'))
  const notices = readFileSync(join(process.cwd(), 'THIRD_PARTY_NOTICES.md'), 'utf-8')

  assert.equal(manifest.private, true)
  assert.deepEqual(manifest.files, ['LICENSE', 'README.md', 'THIRD_PARTY_NOTICES.md'])
  assert.doesNotMatch(notices, /<https:\/\/github\.com\/[^>]+\/issues>/)
})
