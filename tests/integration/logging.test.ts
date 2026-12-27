import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';

const repoRoot = resolve(fileURLToPath(new URL('../../', import.meta.url)));

async function freePort(): Promise<number> {
  const probe = createServer();
  await new Promise<void>((done, fail) => {
    probe.once('error', fail);
    probe.listen(0, '127.0.0.1', () => done());
  });
  const address = probe.address();
  if (address === null || typeof address === 'string') {
    throw new Error('Could not determine an ephemeral port');
  }
  const { port } = address;
  await new Promise<void>((done) => probe.close(() => done()));
  return port;
}

async function waitForHealth(url: string, child: ChildProcessWithoutNullStreams): Promise<void> {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    if (child.exitCode !== null) {
      throw new Error(`Server exited early with code ${child.exitCode}`);
    }
    try {
      const response = await fetch(`${url}/api/health`);
      if (response.ok) {
        return;
      }
    } catch {
      // Server still starting.
    }
    await new Promise((done) => setTimeout(done, 100));
  }
  throw new Error('Server did not become healthy');
}

async function stopProcess(child: ChildProcessWithoutNullStreams): Promise<void> {
  const exited = new Promise<void>((done) => child.once('exit', () => done()));
  const stdoutEnded = new Promise<void>((done) => {
    if (child.stdout.readableEnded) {
      done();
      return;
    }
    child.stdout.once('end', () => done());
  });
  child.kill('SIGTERM');
  await Promise.all([exited, stdoutEnded]);
}

describe('Server log redaction', () => {
  const processes: ChildProcessWithoutNullStreams[] = [];
  const tempDirs: string[] = [];

  afterEach(() => {
    for (const child of processes.splice(0)) {
      if (child.exitCode === null) {
        child.kill('SIGKILL');
      }
    }
    for (const dir of tempDirs.splice(0)) {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('logs structured metadata only and never echoes submitted feedback', async () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'efms-log-test-'));
    tempDirs.push(tempDir);
    const port = await freePort();
    const baseUrl = `http://127.0.0.1:${port}`;
    const sentinel = 'SENSITIVE_ATTENDEE_COMMENT_DO_NOT_LOG_7f3a91';

    const child = spawn(process.execPath, ['--import', 'tsx', 'backend/api/src/server.ts'], {
      cwd: repoRoot,
      env: {
        ...process.env,
        NODE_ENV: 'test',
        API_HOST: '127.0.0.1',
        API_PORT: String(port),
        DATABASE_PATH: join(tempDir, 'feedback.sqlite'),
        FEEDBACK_RATE_LIMIT_MAX: '100',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    processes.push(child);

    let output = '';
    child.stdout.on('data', (chunk: Buffer) => {
      output += chunk.toString();
    });
    child.stderr.on('data', (chunk: Buffer) => {
      output += chunk.toString();
    });

    await waitForHealth(baseUrl, child);
    const response = await fetch(`${baseUrl}/api/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventId: 'evt-seed-001', rating: 4, comment: sentinel }),
    });
    expect(response.status).toBe(201);

    // Exercise an error path too; canonical errors must not echo bodies or stack traces.
    const malformed = await fetch(`${baseUrl}/api/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"broken":',
    });
    expect(malformed.status).toBe(400);

    await stopProcess(child);
    // Allow final stdout/stderr chunks to flush after process exit.
    await new Promise((done) => setTimeout(done, 100));
    const lines = output
      .trim()
      .split('\n')
      .filter((line) => line.length > 0);
    expect(lines.length).toBeGreaterThan(0);
    expect(output).not.toContain(sentinel);
    expect(output).not.toContain('INVALID_JSON');
    expect(output).not.toContain('DATABASE_PATH');

    for (const line of lines) {
      const entry: unknown = JSON.parse(line);
      expect(entry).toMatchObject({ level: 'info', event: expect.any(String) });
    }
    expect(lines.some((line) => line.includes('"event":"api_started"'))).toBe(true);
    // On Windows, child.kill('SIGTERM') terminates without delivering SIGTERM to
    // the process handler, so the shutdown_requested log line is not guaranteed.
  }, 20_000);
});
