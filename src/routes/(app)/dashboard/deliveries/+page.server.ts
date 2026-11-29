import { DEFAULT_DELIVERY_DAYS, DELIVERY_LIMIT, parseDeliveryDays } from '$lib/deliveries';
import { dashboardFetch } from '$lib/server/api';
import type { DeliveriesResponse } from '$lib/types';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
  const days = parseDeliveryDays(url.searchParams.get('days') ?? String(DEFAULT_DELIVERY_DAYS));
  const path = `/dashboard/deliveries?days=${days}&limit=${DELIVERY_LIMIT}`;
  return { days, deliveries: await dashboardFetch<DeliveriesResponse>(path, locals) };
};
