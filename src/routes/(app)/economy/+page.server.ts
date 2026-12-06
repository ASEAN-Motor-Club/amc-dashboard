import { publicApiFetch } from '$lib/components/gov/publicApi';
import type {
  EconomyContributor,
  EconomyDepot,
  EconomyNPLLoan,
  EconomyOverview,
  EconomySectorHealth,
} from '$lib/components/gov/types';
import type { PageServerLoad } from './$types';

const ALLOWED_DAYS = new Set([1, 7, 30, 90]);

function parseDays(raw: string | null): number {
  const num = Number(raw);
  return Number.isInteger(num) && ALLOWED_DAYS.has(num) ? num : 7;
}

export const load: PageServerLoad = async ({ url }) => {
  const days = parseDays(url.searchParams.get('days'));

  const [overview, contributors, sectors, depots, npl] = await Promise.all([
    publicApiFetch<EconomyOverview>('/v1/economy/overview/'),
    publicApiFetch<EconomyContributor[]>(`/v1/economy/contributors/?days=${days}&limit=20`),
    publicApiFetch<EconomySectorHealth[]>('/v1/economy/sectors/'),
    publicApiFetch<EconomyDepot[]>('/v1/economy/depots/'),
    publicApiFetch<EconomyNPLLoan[]>('/v1/economy/npl/'),
  ]);

  return {
    days,
    overview,
    contributors,
    sectors,
    depots,
    npl,
  };
};
