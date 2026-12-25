import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineConfig } from '@playwright/test';

// Browser suites run against a temporary SQLite database outside the repository.
// The web-server wrapper resets it before booting the built API, so every run
// starts from the deterministic seeds and never touches `data/event-feedback.sqlite`.
const e2eDatabasePath = join(tmpdir(), 'event-feedback-e2e', 'feedback.sqlite');

export default defineConfig({
  testDir: '.',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:3001',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'node tests/support/e2e-server.mjs',
    url: 'http://127.0.0.1:3001/api/health',
    reuseExistingServer: false,
    timeout: 30_000,
    env: {
      NODE_ENV: 'test',
      API_HOST: '127.0.0.1',
      API_PORT: '3001',
      DATABASE_PATH: e2eDatabasePath,
      // Browser suites submit many responses; keep the submission throttle out of the way.
      FEEDBACK_RATE_LIMIT_MAX: '1000',
    },
  },
});
