import { socialEndpoints } from '$lib/api/endpoints/social';
import type { CreditsResponse } from '$lib/api/types/social';
import { dashboardFetch } from '$lib/server/api';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  const credits = await dashboardFetch<CreditsResponse>(socialEndpoints.credits(), locals);
  return { credits };
};
