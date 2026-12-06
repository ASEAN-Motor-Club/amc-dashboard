import { settingsEndpoints } from '$lib/api/endpoints';
import type { DeliveriesSummaryResponse, SessionsResponse } from '$lib/api/types/settings';
import { parseSeriesDays } from '$lib/charts';
import { DEFAULT_DELIVERY_DAYS, DELIVERY_LIMIT, parseDeliveryDays } from '$lib/deliveries';
import { characterPath, dashboardFetch } from '$lib/server/api';
import type { DeliveriesResponse, SeriesResponse } from '$lib/types';
import type { PageServerLoad } from './$types';

export type DeliveriesTab = 'overview' | 'summary' | 'sessions';
const VALID_TABS = new Set<DeliveriesTab>(['overview', 'summary', 'sessions']);

function parseTab(raw: string | null): DeliveriesTab {
  if (raw && VALID_TABS.has(raw as DeliveriesTab)) return raw as DeliveriesTab;
  return 'overview';
}

export const load: PageServerLoad = async ({ locals, parent, url }) => {
  const { selectedCharacter } = await parent();
  const guid = selectedCharacter?.guid ?? null;
  const days = parseDeliveryDays(url.searchParams.get('days') ?? String(DEFAULT_DELIVERY_DAYS));
  // The table window stays 7/30/90; the independent series window accepts
  // 30/90/365 and lives in its own query parameter.
  const seriesDays = parseSeriesDays(url.searchParams.get('series'));
  const tab = parseTab(url.searchParams.get('tab'));

  const [deliveries, series, summary, sessions] = await Promise.all([
    dashboardFetch<DeliveriesResponse>(
      characterPath(`/dashboard/deliveries?days=${days}&limit=${DELIVERY_LIMIT}`, guid),
      locals,
    ),
    dashboardFetch<SeriesResponse>(
      characterPath(`/dashboard/series?metric=deliveries&days=${seriesDays}`, guid),
      locals,
    ),
    dashboardFetch<DeliveriesSummaryResponse>(
      settingsEndpoints.deliveriesSummary(guid, days),
      locals,
    ),
    dashboardFetch<SessionsResponse>(settingsEndpoints.sessions(guid, days), locals),
  ]);
  return { days, seriesDays, tab, deliveries, series, summary, sessions };
};
