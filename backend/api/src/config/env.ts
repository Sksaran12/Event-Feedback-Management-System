import { existsSync } from 'node:fs';
import { isAbsolute, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

/** Repository root, derived from `backend/api/src/config` (works from src and dist). */
const REPOSITORY_ROOT = resolve(fileURLToPath(new URL('../../../../', import.meta.url)));

/** Default local SQLite file (inside the Git-ignored `data/` directory). */
export const DEFAULT_DATABASE_PATH = resolve(REPOSITORY_ROOT, 'data', 'event-feedback.sqlite');

const positiveInt = (fallback: number) =>
  z.coerce.number().int().positive().default(fallback) as z.ZodDefault<z.ZodNumber>;

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_HOST: z.string().trim().min(1).default('127.0.0.1'),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  DATABASE_PATH: z.string().trim().min(1).default(DEFAULT_DATABASE_PATH),
  FEEDBACK_RATE_LIMIT_WINDOW_MS: positiveInt(60_000),
  FEEDBACK_RATE_LIMIT_MAX: positiveInt(30),
});

type RawEnv = z.infer<typeof envSchema>;

export interface AppEnv extends Omit<RawEnv, 'DATABASE_PATH'> {
  /** Absolute path for file databases, or `:memory:` for ephemeral databases. */
  readonly DATABASE_PATH: string;
}

function resolveDatabasePath(rawPath: string): string {
  if (rawPath === ':memory:') {
    return rawPath;
  }
  return isAbsolute(rawPath) ? rawPath : resolve(REPOSITORY_ROOT, rawPath);
}

/**
 * Loads the optional repository-root `.env` file (does not override existing
 * process environment variables) and validates the environment.
 */
export function loadEnv(env: NodeJS.ProcessEnv = process.env): AppEnv {
  const rootEnvPath = resolve(REPOSITORY_ROOT, '.env');
  const loadEnvFile = (process as NodeJS.Process & { loadEnvFile?: (path: string) => void })
    .loadEnvFile;
  if (existsSync(rootEnvPath) && typeof loadEnvFile === 'function') {
    loadEnvFile.call(process, rootEnvPath);
  }

  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    const fields = parsed.error.issues.map((issue) => issue.path.join('.') || 'env').join(', ');
    throw new Error(`Invalid environment configuration: ${fields}`);
  }
  return {
    ...parsed.data,
    DATABASE_PATH: resolveDatabasePath(parsed.data.DATABASE_PATH),
  };
}
