import { publicApiFetch } from '$lib/components/gov/publicApi';
import type { SupplyChainContributor, SupplyChainEventDetail } from '$lib/components/gov/types';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    error(404, 'Supply-chain event not found');
  }

  const [event, leaderboard] = await Promise.all([
    publicApiFetch<SupplyChainEventDetail>(`/v1/supply-chain-events/${id}/`),
    publicApiFetch<SupplyChainContributor[]>(`/v1/supply-chain-events/${id}/leaderboard/`),
  ]);

  if (event.state === 'error' && event.status === 404) {
    error(404, 'Supply-chain event not found');
  }

  return { event, leaderboard };
};
