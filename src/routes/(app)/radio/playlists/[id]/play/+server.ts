import type { RadioPlaylistPlayResponse } from '$lib/api/types/radio';
import { selectedCharacterGuid } from '$lib/server/character';
import { proxyRadioWrite } from '$lib/server/radioProxy';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ cookies, locals, params }) => {
  const characterGuid = await selectedCharacterGuid(locals, cookies);
  return proxyRadioWrite<RadioPlaylistPlayResponse>(
    `/dashboard/radio/playlists/${params.id}/play`,
    'POST',
    locals,
    { character_guid: characterGuid },
  );
};
