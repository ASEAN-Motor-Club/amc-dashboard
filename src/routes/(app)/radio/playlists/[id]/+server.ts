import type {
  RadioPlaylistDetailResponse,
  RadioPlaylistMutationResponse,
} from '$lib/api/types/radio';
import { proxyRadioGet, proxyRadioWrite, readJsonObject } from '$lib/server/radioProxy';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, params }) =>
  proxyRadioGet<RadioPlaylistDetailResponse>(`/dashboard/radio/playlists/${params.id}`, locals);

export const PATCH: RequestHandler = async ({ locals, params, request }) => {
  const body = await readJsonObject(request);
  return proxyRadioWrite<RadioPlaylistMutationResponse>(
    `/dashboard/radio/playlists/${params.id}`,
    'PATCH',
    locals,
    { name: typeof body.name === 'string' ? body.name : '' },
  );
};

export const DELETE: RequestHandler = async ({ locals, params }) =>
  proxyRadioWrite<RadioPlaylistMutationResponse>(
    `/dashboard/radio/playlists/${params.id}`,
    'DELETE',
    locals,
  );
