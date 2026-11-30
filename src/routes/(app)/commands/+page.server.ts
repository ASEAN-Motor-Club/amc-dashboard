import { dashboardFetch } from '$lib/server/api';
import type { CommandsResponse } from '$lib/types';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => ({
  commands: await dashboardFetch<CommandsResponse>('/dashboard/commands', locals),
});
