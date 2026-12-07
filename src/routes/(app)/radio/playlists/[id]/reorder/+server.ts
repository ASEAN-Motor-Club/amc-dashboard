import type { RadioPlaylistMutationResponse } from '$lib/api/types/radio';
import { proxyRadioWrite, readJsonObject } from '$lib/server/radioProxy';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ locals, params, request }) => {
  const body = await readJsonObject(request);
  return proxyRadioWrite<RadioPlaylistMutationResponse>(
    `/dashboard/radio/playlists/${params.id}/reorder`,
    'POST',
    locals,
    {
      song_id: Number(body.song_id),
      direction: typeof body.direction === 'string' ? body.direction : 'up',
    },
  );
};
