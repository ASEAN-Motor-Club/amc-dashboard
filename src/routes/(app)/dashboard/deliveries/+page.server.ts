import { parseSeriesDays } from '$lib/charts';
import { DEFAULT_DELIVERY_DAYS, DELIVERY_LIMIT, parseDeliveryDays } from '$lib/deliveries';
import { characterPath, dashboardFetch } from '$lib/server/api';
import type { DeliveriesResponse, SeriesResponse } from '$lib/types';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, parent, url }) => {
  const { selectedCharacter } = await parent();
  const guid = selectedCharacter?.guid ?? null;
  const days = parseDeliveryDays(url.searchParams.get('days') ?? String(DEFAULT_DELIVERY_DAYS));
  // The table window stays 7/30/90; the independent series window accepts
  // 30/90/365 and lives in its own query parameter.
  const seriesDays = parseSeriesDays(url.searchParams.get('series'));
  const [deliveries, series] = await Promise.all([
    dashboardFetch<DeliveriesResponse>(
      characterPath(`/dashboard/deliveries?days=${days}&limit=${DELIVERY_LIMIT}`, guid),
      locals,
    ),
    dashboardFetch<SeriesResponse>(
      characterPath(`/dashboard/series?metric=deliveries&days=${seriesDays}`, guid),
      locals,
    ),
  ]);
  return { days, seriesDays, deliveries, series };
};
