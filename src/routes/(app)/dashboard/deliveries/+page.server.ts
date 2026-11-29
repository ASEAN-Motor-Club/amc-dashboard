import { DEFAULT_DELIVERY_DAYS, DELIVERY_LIMIT, parseDeliveryDays } from '$lib/deliveries';
import { characterPath, dashboardFetch } from '$lib/server/api';
import type { DeliveriesResponse } from '$lib/types';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, parent, url }) => {
  const { selectedCharacter } = await parent();
  const days = parseDeliveryDays(url.searchParams.get('days') ?? String(DEFAULT_DELIVERY_DAYS));
  const path = characterPath(
    `/dashboard/deliveries?days=${days}&limit=${DELIVERY_LIMIT}`,
    selectedCharacter?.guid ?? null,
  );
  return { days, deliveries: await dashboardFetch<DeliveriesResponse>(path, locals) };
};
