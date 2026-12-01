import { dashboardFetch } from '$lib/server/api';
import type { StreakResponse } from '$lib/types';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => ({
  // Account-wide: the streak belongs to the Steam account, so the request
  // deliberately carries no character selection.
  streak: await dashboardFetch<StreakResponse>('/dashboard/streak', locals),
});
