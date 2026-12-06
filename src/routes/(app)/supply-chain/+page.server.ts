import { publicApiFetch } from '$lib/components/gov/publicApi';
import type { SupplyChainEventListItem } from '$lib/components/gov/types';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
  const events = await publicApiFetch<SupplyChainEventListItem[]>('/v1/supply-chain-events/');
  return { events };
};
