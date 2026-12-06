import { parseSeriesDays } from '$lib/charts';
import type {
  GovActivateResponse,
  GovOverviewResponse,
  GovTab,
  GovTreasuryResponse,
  UbiToggleResponse,
} from '$lib/components/gov/types';
import { characterPath, dashboardFetch, dashboardRequest } from '$lib/server/api';
import { selectedCharacterGuid } from '$lib/server/character';
import type { GovResponse, SeriesResponse } from '$lib/types';
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

const GOV_TABS = new Set<GovTab>(['employment', 'ubi', 'treasury', 'ministry']);

function parseGovTab(raw: string | null): GovTab {
  if (raw && GOV_TABS.has(raw as GovTab)) return raw as GovTab;
  return 'employment';
}

function parseIsoDate(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : null;
}

export const load: PageServerLoad = async ({ locals, parent, url }) => {
  const { selectedCharacter } = await parent();
  const guid = selectedCharacter?.guid ?? null;
  const days = parseSeriesDays(url.searchParams.get('days'));
  const tab = parseGovTab(url.searchParams.get('tab'));
  const targetDate = parseIsoDate(url.searchParams.get('target_date'));
  const treasuryPath = targetDate
    ? `/dashboard/gov/treasury?target_date=${encodeURIComponent(targetDate)}`
    : '/dashboard/gov/treasury';

  const [gov, series, overview, treasury] = await Promise.all([
    dashboardFetch<GovResponse>(characterPath('/dashboard/gov', guid), locals),
    dashboardFetch<SeriesResponse>(
      characterPath(`/dashboard/series?metric=gov&days=${days}`, guid),
      locals,
    ),
    dashboardFetch<GovOverviewResponse>(characterPath('/dashboard/gov/overview', guid), locals),
    dashboardFetch<GovTreasuryResponse>(treasuryPath, locals),
  ]);

  return { gov, series, overview, treasury, days, tab, targetDate };
};

export const actions = {
  activateGov: async ({ cookies, locals }) => {
    if (!locals.session) redirect(302, '/auth/login');
    const characterGuid = await selectedCharacterGuid(locals, cookies);
    const response = await dashboardRequest<GovActivateResponse>(
      '/dashboard/gov/activate',
      locals,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ character_guid: characterGuid }),
      },
    );
    if (response.state !== 'ok') {
      const status = response.state === 'error' && response.status >= 500 ? 503 : 400;
      return fail(status, {
        action: 'activateGov' as const,
        error: response.state === 'error' ? (response.code ?? 'activate_failed') : 'unauthorized',
      });
    }
    return { action: 'activateGov' as const, activateResult: response.data };
  },

  toggleUbi: async ({ cookies, locals, request }) => {
    if (!locals.session) redirect(302, '/auth/login');
    const formData = await request.formData();
    const rawReject = formData.get('reject_ubi');
    const rejectUbi = rawReject === 'true' ? true : rawReject === 'false' ? false : undefined;
    const characterGuid = await selectedCharacterGuid(locals, cookies);

    const response = await dashboardRequest<UbiToggleResponse>('/dashboard/character/ubi', locals, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        character_guid: characterGuid,
        ...(rejectUbi !== undefined ? { reject_ubi: rejectUbi } : {}),
      }),
    });
    if (response.state !== 'ok') {
      const status = response.state === 'error' && response.status >= 500 ? 503 : 400;
      return fail(status, {
        action: 'toggleUbi' as const,
        error: response.state === 'error' ? (response.code ?? 'ubi_failed') : 'unauthorized',
      });
    }
    return { action: 'toggleUbi' as const, ubiResult: response.data };
  },
} satisfies Actions;
