import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const contractsEntry = fileURLToPath(new URL('./packages/contracts/src/index.ts', import.meta.url));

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
        'packages/contracts/src/**/*.ts',
        'apps/api/src/config/**/*.ts',
        'apps/api/src/db/database.ts',
        'apps/api/src/db/migrations.ts',
        'apps/api/src/db/seeds.ts',
        'apps/api/src/middleware/**/*.ts',
        'apps/api/src/repositories/**/*.ts',
        'apps/api/src/services/**/*.ts',
        'apps/web/src/features/**/*.ts',
      ],
      thresholds: {
        lines: 80,
        statements: 80,
        functions: 80,
      },
    },
  },
});
