#!/usr/bin/env node
/**
 * Baseline local secret scanner.
 * Scans files tracked or untracked-but-not-ignored by Git for common credential
 * patterns. It is a lightweight heuristic gate, NOT a replacement for a full
 * scanner such as gitleaks or trufflehog (not installed in this environment).
 * Exit code 1 when any finding is detected. Never prints the secret value.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const rules = [
  {
    id: 'private-key-block',
    regex: /-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/,
    description: 'Private key block',
  },
  {
    id: 'aws-access-key-id',
    regex: /\bAKIA[0-9A-Z]{16}\b/,
    description: 'AWS access key id',
  },
  {
    id: 'github-token',
    regex: /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{40,})\b/,
    description: 'GitHub personal access token',
  },
  {
    id: 'openai-style-key',
    regex: /\bsk-[A-Za-z0-9]{20,}\b/,
    description: 'API secret key (sk- prefix)',
  },
  {
    id: 'slack-token',
    regex: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/,
    description: 'Slack token',
  },
  {
    id: 'literal-secret-assignment',
    regex:
      /(?:password|passwd|secret|api[_-]?key|access[_-]?token|auth[_-]?token)\s*[:=]\s*['"][^'"\s]{12,}['"]/i,
    description: 'Hard-coded secret-like literal assignment',
  },
];

let files = [];
try {
  const output = execFileSync(
    'git',
    ['ls-files', '--cached', '--others', '--exclude-standard', '-z'],
    {
      cwd: root,
      encoding: 'utf8',
    },
  );
  files = output.split('\0').filter(Boolean);
} catch {
  console.error('Unable to enumerate repository files with git. Run inside a Git repository.');
  process.exit(2);
}

const textExtensions = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.mjs',
  '.cjs',
  '.json',
  '.jsonc',
  '.md',
  '.yml',
  '.yaml',
  '.css',
  '.html',
  '.example',
  '.config',
  '.lint',
  '.rtk',
  '.txt',
  '.sql',
  '.toml',
  '',
]);

const findings = [];
let scanned = 0;
for (const rel of files) {
  const full = join(root, rel);
  let stat;
  try {
    stat = statSync(full);
  } catch {
    continue;
  }
  if (!stat.isFile() || stat.size > 2_000_000) {
    continue;
  }
  const dotIndex = rel.lastIndexOf('.');
  const ext = dotIndex === -1 ? '' : rel.slice(dotIndex);
  if (!textExtensions.has(ext) && !rel.startsWith('.env')) {
    continue;
  }
  let text;
  try {
    text = readFileSync(full, 'utf8');
  } catch {
    continue;
  }
  if (text.includes('\u0000')) {
    continue;
  }
  scanned += 1;
  const lines = text.split(/\r?\n/);
  for (const rule of rules) {
    for (let i = 0; i < lines.length; i += 1) {
      if (rule.regex.test(lines[i])) {
        findings.push({ file: rel, line: i + 1, rule: rule.id, description: rule.description });
      }
    }
  }
}

console.log(`Secret scan: inspected ${scanned} text files against ${rules.length} rules.`);
if (findings.length > 0) {
  console.error('Potential secrets detected (values redacted):');
  for (const finding of findings) {
    console.error(`  ${finding.file}:${finding.line} [${finding.rule}] ${finding.description}`);
  }
  process.exit(1);
}
console.log(
  'Secret scan PASSED with baseline heuristics. Note: not a substitute for gitleaks/trufflehog in CI.',
);
