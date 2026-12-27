#!/usr/bin/env node
/**
 * G0 scaffold validator.
 * Verifies required repository paths, parseable policy manifests, workspace
 * linkage between manifests and real scripts, documentation presence, Git
 * hygiene rules, and runtime pinning. Exit code 0 only when every check passes.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];
const passed = [];

function check(id, condition, okDetail, failDetail) {
  if (condition) {
    passed.push(`PASS ${id}: ${okDetail}`);
  } else {
    failures.push(`FAIL ${id}: ${failDetail ?? okDetail}`);
  }
}

function readText(relPath) {
  return readFileSync(join(root, relPath), 'utf8');
}

function readJson(relPath) {
  return JSON.parse(readText(relPath));
}

// 1. Required paths ---------------------------------------------------------
const requiredFiles = [
  'AGENTS.md',
  'memory.md',
  'decision.md',
  'workflows.md',
  'Ponytail.rtk',
  'standards.config',
  'Test.lint',
  'README.md',
  '.gitignore',
  '.editorconfig',
  '.env.example',
  '.node-version',
  'package.json',
  'package-lock.json',
  'tsconfig.base.json',
  'eslint.config.js',
  'prettier.config.js',
  'frontend/package.json',
  'frontend/tsconfig.json',
  'frontend/vite.config.ts',
  'frontend/index.html',
  'frontend/src/main.ts',
  'frontend/src/services/api.ts',
  'frontend/src/styles/main.css',
  'backend/api/package.json',
  'backend/api/tsconfig.json',
  'backend/api/src/app.ts',
  'backend/api/src/server.ts',
  'backend/api/src/config/env.ts',
  'backend/api/src/routes/system.ts',
  'backend/api/src/middleware/request-id.ts',
  'backend/api/src/middleware/error-handler.ts',
  'backend/api/src/middleware/api-error.ts',
  'backend/contracts/package.json',
  'backend/contracts/tsconfig.json',
  'backend/contracts/src/index.ts',
  'scripts/validate-scaffold.mjs',
  'scripts/release-check.mjs',
  'scripts/secret-scan.mjs',
  'tests/unit/contracts.test.ts',
  'tests/integration/system.test.ts',
  'tests/e2e/smoke.spec.ts',
  'tests/accessibility/smoke.spec.ts',
  'docs/PRD.md',
  'docs/ARCHITECTURE.md',
  'docs/API.md',
  'docs/DATA_MODEL.md',
  'docs/ROADMAP.md',
  'docs/TEST_PLAN.md',
  'docs/THREAT_MODEL.md',
  'docs/DEPLOYMENT.md',
  'docs/SCAFFOLD_VALIDATION.md',
  'references/README.md',
  'references/source-register.md',
  'references/framework-notes.md',
  'references/security-accessibility.md',
  'references/verification-log.md',
  '.github/workflows/ci.yml',
];

const requiredDirs = [
  'frontend/src/pages',
  'frontend/src/components',
  'frontend/src/services',
  'frontend/src/styles',
  'backend/api/src/config',
  'backend/api/src/routes',
  'backend/api/src/middleware',
  'backend/api/src/services',
  'backend/api/src/repositories',
  'backend/api/src/db',
  'backend/contracts/src',
  'backend/database/migrations',
  'backend/database/seeds',
  'tests/unit',
  'tests/integration',
  'tests/e2e',
  'tests/fixtures',
  'tests/accessibility',
  'scripts',
  'docs',
  'references',
  '.github/workflows',
];

for (const rel of requiredFiles) {
  const full = join(root, rel);
  const ok = existsSync(full) && statSync(full).isFile() && statSync(full).size > 0;
  check(`PATH-FILE ${rel}`, ok, 'present and non-empty', 'missing or empty');
}
for (const rel of requiredDirs) {
  const full = join(root, rel);
  check(`PATH-DIR ${rel}`, existsSync(full) && statSync(full).isDirectory(), 'present', 'missing');
}

// 2. JSON manifests ---------------------------------------------------------
let rootPkg = {};
try {
  rootPkg = readJson('package.json');
} catch (error) {
  failures.push(`FAIL JSON package.json: ${error.message}`);
}

const ponytail = readJson('Ponytail.rtk');
for (const key of [
  'schemaVersion',
  'lastAuditedAt',
  'environment',
  'skills',
  'mcpServers',
  'localTools',
  'approvedCapabilities',
  'permissionBoundaries',
  'findings',
  'blockers',
  'nextAudit',
]) {
  check(`PONYTAIL-KEY ${key}`, key in ponytail, 'present', 'missing required field');
}
check(
  'PONYTAIL-SKILLS',
  Array.isArray(ponytail.skills) && ponytail.skills.every((s) => s.id && s.status),
  `${ponytail.skills?.length ?? 0} skill entries with id/status`,
  'skills must be an array of entries with id and status',
);
check(
  'PONYTAIL-TOOLS',
  Array.isArray(ponytail.localTools) && ponytail.localTools.length > 0,
  `${ponytail.localTools?.length ?? 0} local tool entries`,
  'localTools array is missing or empty',
);

const standards = readJson('standards.config');
check(
  'STANDARDS-VERSION',
  Boolean(standards.schemaVersion),
  'schemaVersion set',
  'missing schemaVersion',
);
for (const category of [
  'designPrinciples',
  'code',
  'security',
  'accessibility',
  'operations',
  'release',
]) {
  const entry = standards.categories?.[category];
  const ok =
    entry &&
    Array.isArray(entry.requirements) &&
    entry.requirements.length > 0 &&
    Array.isArray(entry.enforcement) &&
    entry.enforcement.length > 0 &&
    entry.enforcement.every(
      (item) => item && item.type && (item.checkId || item.script || item.procedure),
    );
  check(
    `STANDARDS-${category}`,
    ok,
    'requirements and enforcement mapped',
    'missing category, requirements, or enforcement mapping',
  );
}

try {
  const testLint = readJson('Test.lint');
  check(
    'TESTLINT-SHAPE',
    Array.isArray(testLint.checks) &&
      Array.isArray(testLint.pendingChecks) &&
      Array.isArray(testLint.manualChecks),
    `${testLint.checks?.length ?? 0} active checks, ${testLint.pendingChecks?.length ?? 0} pending, ${testLint.manualChecks?.length ?? 0} manual`,
    'checks/pendingChecks/manualChecks arrays required',
  );
  for (const entry of testLint.checks ?? []) {
    let ok = Boolean(entry.id && entry.category && entry.phase && entry.command && entry.evidence);
    const match = /^npm run ([a-z0-9:]+)$/.exec(entry.command ?? '');
    if (match) {
      ok = ok && Boolean(rootPkg.scripts?.[match[1]]);
    } else if ((entry.command ?? '').startsWith('node ')) {
      const scriptPath = entry.command.split(/\s+/)[1];
      ok = ok && Boolean(scriptPath) && existsSync(join(root, scriptPath));
    }
    check(
      `TESTLINT-CHECK ${entry.id}`,
      ok,
      `${entry.command} maps to a real executable script`,
      `${entry.command} does not map to an existing script or missing fields`,
    );
  }
} catch (error) {
  failures.push(`FAIL JSON Test.lint: ${error.message}`);
}

// 3. Root scripts and workspace linkage -------------------------------------
const requiredScripts = [
  'dev',
  'build',
  'start',
  'format:check',
  'lint',
  'typecheck',
  'test:unit',
  'test:integration',
  'test:e2e',
  'test:a11y',
  'security:audit',
  'security:secrets',
  'validate:scaffold',
  'validate:release',
];
for (const script of requiredScripts) {
  check(
    `SCRIPT ${script}`,
    Boolean(rootPkg.scripts?.[script]),
    'defined in root package.json',
    'missing',
  );
}
check(
  'WORKSPACES',
  Array.isArray(rootPkg.workspaces) &&
    rootPkg.workspaces.includes('frontend') &&
    rootPkg.workspaces.includes('backend/api') &&
    rootPkg.workspaces.includes('backend/contracts'),
  'frontend, backend/api and backend/contracts configured',
  'workspaces missing',
);
check(
  'PRIVATE',
  rootPkg.private === true,
  'root package is private',
  'root package must be private',
);
check(
  'ENGINES',
  Boolean(rootPkg.engines?.node),
  `node ${rootPkg.engines?.node}`,
  'engines.node missing',
);

const contractsPkg = readJson('backend/contracts/package.json');
const apiPkg = readJson('backend/api/package.json');
const webPkg = readJson('frontend/package.json');
check(
  'LINK api->contracts',
  Boolean(apiPkg.dependencies?.[contractsPkg.name]),
  `${contractsPkg.name} declared`,
  'api must depend on the shared contracts workspace',
);
check(
  'LINK web->contracts',
  Boolean(webPkg.dependencies?.[contractsPkg.name]),
  `${contractsPkg.name} declared`,
  'web must depend on the shared contracts workspace',
);

// 4. Governance and docs content --------------------------------------------
const contentChecks = [
  ['AGENTS.md', ['Definition of done', 'Security', 'Accessibility', 'README.md']],
  ['memory.md', ['Current phase', 'Next prioritized task', 'ADR-001']],
  ['decision.md', ['ADR-001', 'ADR-005', 'ADR-007', 'Proposed']],
  ['workflows.md', ['npm run dev', 'Debugging workflow', 'Release workflow']],
  ['README.md', ['npm run dev', 'docs/SCAFFOLD_VALIDATION.md', 'http://localhost:5173']],
];
for (const [file, needles] of contentChecks) {
  if (!existsSync(join(root, file))) {
    continue;
  }
  const text = readText(file);
  for (const needle of needles) {
    check(`CONTENT ${file}`, text.includes(needle), `contains "${needle}"`, `missing "${needle}"`);
  }
}

// 5. Git hygiene and env safety ---------------------------------------------
const gitignore = existsSync(join(root, '.gitignore')) ? readText('.gitignore') : '';
for (const pattern of ['node_modules/', '.env', 'dist/', '*.sqlite', 'playwright-report/']) {
  check(`GITIGNORE ${pattern}`, gitignore.includes(pattern), 'ignored', 'pattern missing');
}
check(
  'ENV-EXAMPLE-EXISTS',
  existsSync(join(root, '.env.example')),
  '.env.example present',
  '.env.example missing',
);
check(
  'ENV-NOT-COMMITTED',
  !existsSync(join(root, '.env')),
  'no local .env present in workspace',
  'a local .env exists; ensure it is never committed and remove it from the workspace before handoff',
);
const envExample = existsSync(join(root, '.env.example')) ? readText('.env.example') : '';
check(
  'ENV-EXAMPLE-NO-SECRETS',
  !/(AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{30,}|-----BEGIN .*PRIVATE KEY-----|sk-[A-Za-z0-9]{20,})/.test(
    envExample,
  ),
  'no credential-like values in .env.example',
  'credential-like value detected in .env.example',
);

// 6. Runtime pinning ---------------------------------------------------------
const nodeVersionFile = existsSync(join(root, '.node-version'))
  ? readText('.node-version').trim()
  : '';
check(
  'NODE-PIN',
  /^\d+\.\d+\.\d+$/.test(nodeVersionFile),
  `.node-version pins ${nodeVersionFile}`,
  '.node-version must contain an exact version',
);
const running = process.versions.node;
const [rMajor, rMinor, rPatch] = running.split('.').map(Number);
const [pMajor, pMinor, pPatch] = nodeVersionFile.split('.').map(Number);
const runningAtLeastPin =
  rMajor > pMajor ||
  (rMajor === pMajor && (rMinor > pMinor || (rMinor === pMinor && rPatch >= pPatch)));
check(
  'NODE-RUNTIME',
  runningAtLeastPin,
  `running Node ${running} satisfies pin ${nodeVersionFile}`,
  `running Node ${running} is below pinned ${nodeVersionFile}`,
);

// Report ---------------------------------------------------------------------
for (const line of passed) {
  console.log(line);
}
if (failures.length > 0) {
  console.error('\nScaffold validation FAILED:');
  for (const line of failures) {
    console.error(line);
  }
  console.error(`\n${passed.length} passed, ${failures.length} failed.`);
  process.exit(1);
}
console.log(`\nScaffold validation PASSED: ${passed.length} checks passed, 0 failed.`);
