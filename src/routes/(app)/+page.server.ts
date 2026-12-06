import { socialEndpoints } from '$lib/api/endpoints/social';
import type { EventListResponse } from '$lib/api/types/events';
import type { RadioStateResponse } from '$lib/api/types/radio';
import type { CommunityResponse } from '$lib/api/types/social';
import { characterPath, dashboardFetch } from '$lib/server/api';
import {
  CHARACTER_COOKIE,
  CHARACTER_COOKIE_V2,
  CHARACTER_TTL,
  cookieOptions,
  isCharacterGuid,
  signCharacter,
  validateNext,
} from '$lib/server/session';
import type {
  BankResponse,
  DeliveriesResponse,
  JobsResponse,
  StreakResponse,
  SummaryResponse,
} from '$lib/types';
import { fail, redirect } from '@sveltejs/kit';
import { getEnv, isSecureOrigin } from '../../env';
import type { Actions, PageServerLoad } from './$types';

/**
 * The home page is a cockpit: it pulls one small slice of every feature page
 * and renders each section independently, so one failing backend route
 * degrades a single card instead of blanking the whole overview.
 */
export const load: PageServerLoad = async ({ locals, parent, url }) => {
  if (!locals.session || url.searchParams.get('auth') === 'failed') {
    return {
      guest: true as const,
      me: null,
      summary: null,
      streak: null,
      bank: null,
      deliveries: null,
      jobs: null,
      community: null,
      radio: null,
      events: null,
    };
  }

  const { session, selectedCharacter } = await parent();
  if (!session) {
    return {
      guest: true as const,
      me: null,
      summary: null,
      streak: null,
      bank: null,
      deliveries: null,
      jobs: null,
      community: null,
      radio: null,
      events: null,
    };
  }
  const guid = selectedCharacter?.guid ?? null;
  const scoped = (base: string) => characterPath(base, guid);

  const [me, summary, streak, bank, deliveries, jobs, community, radio, events] = await Promise.all(
    [
      locals.me(),
      dashboardFetch<SummaryResponse>(scoped('/dashboard/summary'), locals),
      // Account-wide by contract: no character in the query string.
      dashboardFetch<StreakResponse>('/dashboard/streak', locals),
      dashboardFetch<BankResponse>(scoped('/dashboard/bank'), locals),
      dashboardFetch<DeliveriesResponse>(scoped('/dashboard/deliveries?days=30&limit=6'), locals),
      dashboardFetch<JobsResponse>(scoped('/dashboard/jobs'), locals),
      dashboardFetch<CommunityResponse>(socialEndpoints.community(guid), locals),
      dashboardFetch<RadioStateResponse>('/dashboard/radio', locals),
      dashboardFetch<EventListResponse>('/dashboard/events', locals),
    ],
  );

  return {
    guest: false as const,
    me,
    summary,
    streak,
    bank,
    deliveries,
    jobs,
    community,
    radio,
    events,
  };
};

/** Selection lives in a signed cookie; the URL is never allowed to set identity. */
export const actions = {
  default: async ({ cookies, locals, request }) => {
    if (!locals.session) redirect(302, '/auth/login');

    const form = await request.formData();
    const raw = form.get('character_guid');
    const guid = isCharacterGuid(raw) ? raw.toLowerCase() : null;
    const next = validateNext(form.get('next')) ?? '/';

    if (guid === null) return fail(400, { error: 'invalid_character' });

    // Re-check the GUID against the live /me list for this JWT: a signed cookie
    // from another player is never accepted just because it parses, and a
    // legacy numeric id is not accepted as an alias.
    const me = await locals.me();
    if (
      me.state !== 'ok' ||
      !me.data.characters.some(
        (character) => character.guid !== null && character.guid.toLowerCase() === guid,
      )
    ) {
      return fail(400, { error: 'invalid_character' });
    }

    const env = getEnv();
    // Setting the versioned cookie retires the legacy numeric-id cookie.
    cookies.delete(CHARACTER_COOKIE, { path: '/' });
    cookies.set(
      CHARACTER_COOKIE_V2,
      signCharacter(guid, env.SESSION_SECRET),
      cookieOptions(isSecureOrigin(env.DASHBOARD_PUBLIC_URL), CHARACTER_TTL),
    );
    redirect(303, next);
  },
} satisfies Actions;
