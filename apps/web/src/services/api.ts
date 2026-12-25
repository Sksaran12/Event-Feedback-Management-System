import {
  apiInfoSchema,
  healthResponseSchema,
  type ApiInfo,
  type HealthResponse,
} from '@event-feedback/contracts';

async function getJson(path: string): Promise<unknown> {
  const response = await fetch(path, { headers: { Accept: 'application/json' } });
  if (!response.ok) {
    throw new Error(`Request to ${path} failed with status ${response.status}`);
  }
  return (await response.json()) as unknown;
}

export async function fetchApiInfo(): Promise<ApiInfo> {
  return apiInfoSchema.parse(await getJson('/api'));
}

export async function fetchHealth(): Promise<HealthResponse> {
  return healthResponseSchema.parse(await getJson('/api/health'));
}
