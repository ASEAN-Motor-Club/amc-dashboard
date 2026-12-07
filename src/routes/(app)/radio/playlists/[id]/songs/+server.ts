import type { RadioPlaylistMutationResponse } from '$lib/api/types/radio';
import { proxyRadioWrite, readJsonObject } from '$lib/server/radioProxy';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ locals, params, request }) => {
  const body = await readJsonObject(request);
  return proxyRadioWrite<RadioPlaylistMutationResponse>(
    `/dashboard/radio/playlists/${params.id}/songs`,
    'POST',
    locals,
    {
      query: typeof body.query === 'string' ? body.query : '',
      title: typeof body.title === 'string' ? body.title : undefined,
    },
    201,
  );
};
