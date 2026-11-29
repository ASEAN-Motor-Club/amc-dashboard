import { dashboardFetch } from '$lib/server/api';
import type { MeResponse } from '$lib/types';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  // Only the signed-in player's own identity is requested; no id comes from the browser.
  return { me: await dashboardFetch<MeResponse>('/dashboard/me', locals) };
};
