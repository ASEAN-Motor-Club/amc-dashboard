import { dashboardFetch } from '$lib/server/api';
import type { BankResponse } from '$lib/types';
import type { PageServerLoad } from './$types';

// The signed-in player is taken only from the JWT in the session cookie.
export const load: PageServerLoad = async ({ locals }) => ({
  bank: await dashboardFetch<BankResponse>('/dashboard/bank', locals),
});
