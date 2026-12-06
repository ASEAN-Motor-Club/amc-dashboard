import { getEnv } from '../../../env';

export type PublicFetchResult<T> = { state: 'ok'; data: T } | { state: 'error'; status: number };

const PUBLIC_TIMEOUT_MS = 8_000;

/**
 * Server-only fetch helper for public `/api/v1/...` backend endpoints.
 * `PUBLIC_API_BASE` already includes `/api`, so paths start with `/v1/...`.
 */
export async function publicApiFetch<T>(path: string): Promise<PublicFetchResult<T>> {
  if (!path.startsWith('/')) {
    return { state: 'error', status: 400 };
  }
  let response: Response;
  try {
    response = await fetch(`${getEnv().PUBLIC_API_BASE}${path}`, {
      signal: AbortSignal.timeout(PUBLIC_TIMEOUT_MS),
    });
  } catch {
    return { state: 'error', status: 502 };
  }
  if (!response.ok) {
    return { state: 'error', status: response.status };
  }
  try {
    return { state: 'ok', data: (await response.json()) as T };
  } catch {
    return { state: 'error', status: 502 };
  }
}
