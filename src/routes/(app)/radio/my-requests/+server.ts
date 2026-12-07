import { json } from '@sveltejs/kit';
import type { RadioUserRequestsResponse } from '$lib/api/types/radio';
import { dashboardFetch } from '$lib/server/api';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals }) => {
  const result = await dashboardFetch<RadioUserRequestsResponse>(
    '/dashboard/radio/my-requests',
    locals,
  );
  if (result.state === 'unauthorized') {
    return json({ error: 'unauthorized' }, { status: 401 });
  }
  if (result.state === 'not_linked' || result.state === 'not_member') {
    return json({ error: result.state }, { status: 403 });
  }
  if (result.state !== 'ok') {
    return json(
      { error: result.code ?? 'radio_unavailable' },
      { status: result.status >= 400 && result.status <= 599 ? result.status : 502 },
    );
  }
  return json(result.data, {
    headers: { 'Cache-Control': 'no-store' },
  });
};
