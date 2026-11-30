import { characterPath, dashboardFetch } from '$lib/server/api';
import type { JobsResponse } from '$lib/types';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, parent }) => {
  const { selectedCharacter } = await parent();
  return {
    jobs: await dashboardFetch<JobsResponse>(
      characterPath('/dashboard/jobs', selectedCharacter?.guid ?? null),
      locals,
    ),
  };
};
