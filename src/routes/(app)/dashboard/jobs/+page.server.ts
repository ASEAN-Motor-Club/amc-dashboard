import { dashboardFetch } from '$lib/server/api';
import type { JobsResponse } from '$lib/types';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => ({
  jobs: await dashboardFetch<JobsResponse>('/dashboard/jobs', locals),
});
