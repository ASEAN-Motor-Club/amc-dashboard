import { getEnv } from '../../env';
import type { SessionPayload } from './session';

export type DashboardResult<T> =
  | { state: 'ok'; data: T }
  | { state: 'unauthorized' }
  | { state: 'not_linked' }
  | { state: 'not_member' }
  | { state: 'error'; status: number; code?: string; confirmation_code?: string };

export interface RequestLocals {
  session: SessionPayload | null;
}

/**
 * Append the selected character to a backend path. Deep links never carry the
 * selection, so the URL is left untouched when nothing is selected; bases that
 * already have a query string use `&` instead of a second `?`.
 */
export function characterPath(base: string, selectedGuid: string | null): string {
  if (selectedGuid === null) return base;
  const separator = base.includes('?') ? '&' : '?';
  return `${base}${separator}character_guid=${encodeURIComponent(selectedGuid)}`;
}

/**
 * Raw backend result that preserves the backend's own status and error code.
 *
 * `dashboardFetch` deliberately collapses every 403 into `not_linked` and drops
 * `retry_after_s`; chat writes need those values verbatim (403 muted,
 * 429 rate_limited with a countdown), so this variant keeps the wire answer.
 */
export type DashboardRequestResult<T> =
  | { state: 'ok'; status: number; data: T }
  | { state: 'unauthorized' }
  | { state: 'error'; status: number; code?: string; retry_after_s?: number };

export async function dashboardRequest<T>(
  path: string,
  locals: RequestLocals,
  init: RequestInit = {},
): Promise<DashboardRequestResult<T>> {
  const jwt = locals.session?.jwt;
  if (!jwt) return { state: 'unauthorized' };
  if (!path.startsWith('/')) return { state: 'error', status: 400 };

  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${jwt}`);

  let response: Response;
  try {
    response = await fetch(`${getEnv().PUBLIC_API_BASE}${path}`, { ...init, headers });
  } catch {
    return { state: 'error', status: 502 };
  }

  if (response.status === 401) return { state: 'unauthorized' };

  const body = (await response.json().catch(() => ({}))) as {
    error?: string;
    code?: string;
    detail?: string;
    retry_after_s?: number;
  };
  if (!response.ok) {
    const code =
      body.error ?? body.code ?? (typeof body.detail === 'string' ? body.detail : undefined);
    return {
      state: 'error',
      status: response.status,
      ...(code ? { code } : {}),
      ...(typeof body.retry_after_s === 'number' ? { retry_after_s: body.retry_after_s } : {}),
    };
  }

  return { state: 'ok', status: response.status, data: body as T };
}

/**
 * Server-only backend client. The player is identified solely by the JWT in
 * the signed session cookie; there is deliberately no player-id argument.
 */
export async function dashboardFetch<T>(
  path: string,
  locals: RequestLocals,
  init: RequestInit = {},
): Promise<DashboardResult<T>> {
  const jwt = locals.session?.jwt;
  if (!jwt) return { state: 'unauthorized' };
  if (!path.startsWith('/')) return { state: 'error', status: 400 };

  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${jwt}`);

  let response: Response;
  try {
    response = await fetch(`${getEnv().PUBLIC_API_BASE}${path}`, { ...init, headers });
  } catch {
    return { state: 'error', status: 502 };
  }

  if (response.status === 401) return { state: 'unauthorized' };
  if (response.status === 403) {
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    return { state: body.error === 'not_member' ? 'not_member' : 'not_linked' };
  }
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as {
      error?: string;
      code?: string;
      detail?: string;
      confirmation_code?: string;
    };
    const code =
      body.error ?? body.code ?? (typeof body.detail === 'string' ? body.detail : undefined);
    return {
      state: 'error',
      status: response.status,
      code,
      confirmation_code: body.confirmation_code,
    };
  }

  try {
    return { state: 'ok', data: (await response.json()) as T };
  } catch {
    return { state: 'error', status: 502 };
  }
}
