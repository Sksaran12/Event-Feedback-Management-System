import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const contractsEntry = fileURLToPath(new URL('./backend/contracts/src/index.ts', import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      // Measure the actual TypeScript source instead of the compiled dist bundle.
      '@event-feedback/contracts': contractsEntry,
    },
  },
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.ts', 'tests/integration/**/*.test.ts'],
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary'],
      reportsDirectory: './coverage',
      // Core validators, services, middleware, persistence, and environment config.
      // Browser DOM/fetch modules are exercised by the Playwright e2e suite instead.
      include: [
        'backend/contracts/src/**/*.ts',
        'backend/api/src/config/**/*.ts',
        'backend/api/src/db/database.ts',
        'backend/api/src/db/migrations.ts',
        'backend/api/src/db/seeds.ts',
        'backend/api/src/middleware/**/*.ts',
        'backend/api/src/repositories/**/*.ts',
        'backend/api/src/services/**/*.ts',
        'frontend/src/features/**/*.ts',
      ],
      thresholds: {
        lines: 80,
        statements: 80,
        functions: 80,
      },
    },
  },
});
