#!/usr/bin/env node
/**
 * Release evidence aggregator.
 * Exits non-zero until the mandatory manual/independent evidence bundle exists.
 * At G0 this is expected to FAIL CLOSED: scaffold completion is not release readiness.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const requiredEvidence = [
  {
    path: 'docs/evidence/security-review.md',
    gate: 'G5',
    description: 'Independent security review and dependency/secret scan disposition',
  },
  {
    path: 'docs/evidence/accessibility-manual-review.md',
    gate: 'G5',
    description: 'Manual keyboard, focus, contrast, and screen-reader review notes',
  },
  {
    path: 'docs/evidence/g5-acceptance-report.md',
    gate: 'G5',
    description: 'FR-01 to FR-11 acceptance evidence and residual risk list',
  },
  {
    path: 'docs/evidence/deployment-smoke-test.md',
    gate: 'G6',
    description: 'Staging smoke-test results against the approved hosting environment',
  },
  {
    path: 'docs/evidence/g6-owner-authorization.md',
    gate: 'G6',
    description: 'Explicit owner authorization for production deployment and access policy',
  },
];

let ready = true;
console.log('Release readiness check (fail-closed):');
for (const item of requiredEvidence) {
  const full = join(root, item.path);
  const present = existsSync(full) && statSync(full).isFile() && statSync(full).size > 0;
  console.log(
    `${present ? 'PRESENT' : 'MISSING'} [${item.gate}] ${item.path} - ${item.description}`,
  );
  if (!present) {
    ready = false;
  }
}

if (!ready) {
  console.error(
    '\nRELEASE NOT READY: one or more mandatory G5/G6 evidence artifacts are missing. This is the expected result at G0 scaffold.',
  );
  process.exit(1);
}

const authorization = readFileSync(join(root, 'docs/evidence/g6-owner-authorization.md'), 'utf8');
if (!/AUTHORIZED/i.test(authorization)) {
  console.error(
    '\nRELEASE NOT READY: G6 evidence does not contain an explicit AUTHORIZED owner decision.',
  );
  process.exit(1);
}

console.log(
  '\nRelease evidence bundle present. Human release owner must still approve deployment.',
);
process.exit(0);
