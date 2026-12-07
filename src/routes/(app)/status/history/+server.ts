import { json } from '@sveltejs/kit';
import { parseStatusHours } from '$lib/components/tools/toolsFormat';
import type { ServerStatusSample } from '$lib/components/tools/types';
import { getEnv } from '../../../../env';
import type { RequestHandler } from './$types';

const PUBLIC_FETCH_TIMEOUT_MS = 8_000;

export const GET: RequestHandler = async ({ url }) => {
  const hours = parseStatusHours(url.searchParams.get('hours'));

  let response: Response;
  try {
    response = await fetch(
      `${getEnv().PUBLIC_API_BASE}/v1/server/status/history/?hours=${hours}&limit=96`,
      { signal: AbortSignal.timeout(PUBLIC_FETCH_TIMEOUT_MS) },
    );
  } catch {
    return json({ error: 'status_history_unavailable' }, { status: 502 });
  }

  if (response.status === 204) {
    return json([], { headers: { 'Cache-Control': 'no-store' } });
  }

  if (!response.ok) {
    return json(
      { error: 'status_history_unavailable' },
      { status: response.status >= 400 && response.status <= 599 ? response.status : 502 },
    );
  }

  try {
    const data = (await response.json()) as ServerStatusSample[];
    return json(data, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return json({ error: 'status_history_unavailable' }, { status: 502 });
  }
};
