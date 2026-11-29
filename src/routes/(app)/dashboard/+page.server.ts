import { dashboardFetch } from '$lib/server/api';
import type { MeResponse, SummaryResponse } from '$lib/types';
import type { PageServerLoad } from './$types';

// Identity and counts both come from JWT-scoped backend calls; nothing from the URL.
export const load: PageServerLoad = async ({ locals }) => ({
  me: await dashboardFetch<MeResponse>('/dashboard/me', locals),
  summary: await dashboardFetch<SummaryResponse>('/dashboard/summary', locals),
});
