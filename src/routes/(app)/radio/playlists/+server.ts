import type {
  RadioPlaylistMutationResponse,
  RadioPlaylistsListResponse,
} from '$lib/api/types/radio';
import { proxyRadioGet, proxyRadioWrite, readJsonObject } from '$lib/server/radioProxy';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals }) =>
  proxyRadioGet<RadioPlaylistsListResponse>('/dashboard/radio/playlists', locals);

export const POST: RequestHandler = async ({ locals, request }) => {
  const body = await readJsonObject(request);
  return proxyRadioWrite<RadioPlaylistMutationResponse>(
    '/dashboard/radio/playlists',
    'POST',
    locals,
    { name: typeof body.name === 'string' ? body.name : '' },
    201,
  );
};
