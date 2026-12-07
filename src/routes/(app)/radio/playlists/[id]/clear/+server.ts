import type { RadioPlaylistMutationResponse } from '$lib/api/types/radio';
import { proxyRadioWrite } from '$lib/server/radioProxy';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ locals, params }) =>
  proxyRadioWrite<RadioPlaylistMutationResponse>(
    `/dashboard/radio/playlists/${params.id}/clear`,
    'POST',
    locals,
  );
