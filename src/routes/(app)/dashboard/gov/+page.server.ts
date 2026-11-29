import { characterPath, dashboardFetch } from '$lib/server/api';
import type { GovResponse } from '$lib/types';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, parent }) => {
  const { selectedCharacter } = await parent();
  return {
    gov: await dashboardFetch<GovResponse>(
      characterPath('/dashboard/gov', selectedCharacter?.guid ?? null),
      locals,
    ),
  };
};
