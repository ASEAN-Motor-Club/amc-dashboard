import { dashboardFetch } from '$lib/server/api';
import type { GovResponse } from '$lib/types';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => ({
  gov: await dashboardFetch<GovResponse>('/dashboard/gov', locals),
});
