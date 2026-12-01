import { dashboardFetch } from '$lib/server/api';
import type { ChatHistoryResponse } from '$lib/types';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => ({
  chat: await dashboardFetch<ChatHistoryResponse>('/dashboard/chat?limit=50', locals),
});
