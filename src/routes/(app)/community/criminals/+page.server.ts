import { socialEndpoints } from '$lib/api/endpoints/social';
import type { CriminalsBoardResponse } from '$lib/api/types/social';
import { dashboardFetch } from '$lib/server/api';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, parent }) => {
  const { selectedCharacter } = await parent();
  const guid = selectedCharacter?.guid ?? null;
  const board = await dashboardFetch<CriminalsBoardResponse>(
    socialEndpoints.criminals(guid),
    locals,
  );
  return {
    board,
    selectedCharacter,
  };
};
