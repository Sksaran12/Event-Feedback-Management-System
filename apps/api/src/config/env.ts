import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_HOST: z.string().min(1).default('127.0.0.1'),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(3001),
});

export type AppEnv = z.infer<typeof envSchema>;

/**
 * Loads the optional repository-root `.env` file (does not override existing
 * process environment variables) and validates the environment.
 */
export function loadEnv(env: NodeJS.ProcessEnv = process.env): AppEnv {
  const rootEnvPath = fileURLToPath(new URL('../../../../.env', import.meta.url));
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
  return parsed.data;
}
