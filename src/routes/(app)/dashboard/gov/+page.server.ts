import { parseSeriesDays } from '$lib/charts';
import { characterPath, dashboardFetch } from '$lib/server/api';
import type { GovResponse, SeriesResponse } from '$lib/types';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, parent, url }) => {
  const { selectedCharacter } = await parent();
  const guid = selectedCharacter?.guid ?? null;
  const days = parseSeriesDays(url.searchParams.get('days'));
  const [gov, series] = await Promise.all([
    dashboardFetch<GovResponse>(characterPath('/dashboard/gov', guid), locals),
    dashboardFetch<SeriesResponse>(
      characterPath(`/dashboard/series?metric=gov&days=${days}`, guid),
      locals,
    ),
  ]);
  return { gov, series, days };
};
