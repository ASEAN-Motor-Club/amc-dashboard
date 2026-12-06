import { randomUUID } from 'node:crypto';
import { fail } from '@sveltejs/kit';
import { eventsEndpoints, rescueEndpoints } from '$lib/api/endpoints';
import type {
  EventDetailResponse,
  EventLegalityResponse,
  EventResultsResponse,
  EventStandingsResponse,
} from '$lib/api/types/events';
import { isValidEventId } from '$lib/components/events/eventFormat';
import { characterPath, dashboardFetch, dashboardRequest } from '$lib/server/api';
import { selectedCharacterGuid } from '$lib/server/character';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, parent }) => {
  const { selectedCharacter } = await parent();
  const eventId = isValidEventId(params.id);
  if (eventId === null) {
    return {
      invalidId: true as const,
      eventId: null,
      detail: null,
      results: null,
      selectedCharacter,
    };
  }

  const guid = selectedCharacter?.guid ?? null;
  const [detail, results] = await Promise.all([
    dashboardFetch<EventDetailResponse>(
      characterPath(eventsEndpoints.detail(eventId), guid),
      locals,
    ),
    dashboardFetch<EventResultsResponse>(eventsEndpoints.results(eventId), locals),
  ]);

  return {
    invalidId: false as const,
    eventId,
    detail,
    results,
    selectedCharacter,
  };
};

export const actions = {
  legality: async ({ cookies, locals, params, request }) => {
    if (!locals.session) return fail(401, { code: 'unauthorized' });
    const eventId = isValidEventId(params.id);
    if (eventId === null) return fail(404, { code: 'not_found' });

    const form = await request.formData().catch(() => new FormData());
    const rawLegality = form.get('legality');
    const legality =
      typeof rawLegality === 'string' && (rawLegality === 'legal' || rawLegality === 'illegal')
        ? rawLegality
        : undefined;
    const announce = form.get('announce') === 'true';
    const guid = await selectedCharacterGuid(locals, cookies);

    const result = await dashboardRequest<EventLegalityResponse>(
      eventsEndpoints.legality(eventId),
      locals,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          ...(legality ? { legality } : {}),
          character_guid: guid,
          announce,
        }),
      },
    );

    if (result.state === 'unauthorized') return fail(401, { code: 'unauthorized' });
    if (result.state !== 'ok') {
      const status = result.status >= 400 && result.status <= 599 ? result.status : 502;
      return fail(status, { code: result.code ?? 'legality_failed' });
    }

    return result.data;
  },

  repair: async ({ cookies, locals }) => {
    if (!locals.session) return fail(401, { code: 'unauthorized' });
    const guid = await selectedCharacterGuid(locals, cookies);

    const result = await dashboardRequest<{ status: string }>(rescueEndpoints.repair(), locals, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'Idempotency-Key': randomUUID(),
      },
      body: JSON.stringify({ character_guid: guid }),
    });

    if (result.state === 'unauthorized') return fail(401, { code: 'unauthorized' });
    if (result.state !== 'ok') {
      const status = result.status >= 400 && result.status <= 599 ? result.status : 502;
      return fail(status, { code: result.code ?? 'repair_failed' });
    }

    return { status: result.data.status ?? 'ok' };
  },

  standings: async ({ locals, params }) => {
    if (!locals.session) return fail(401, { code: 'unauthorized' });
    const eventId = isValidEventId(params.id);
    if (eventId === null) return fail(404, { code: 'not_found' });

    const result = await dashboardRequest<EventStandingsResponse>(
      eventsEndpoints.standings(eventId),
      locals,
    );

    if (result.state === 'unauthorized') return fail(401, { code: 'unauthorized' });
    if (result.state !== 'ok') {
      const status = result.status >= 400 && result.status <= 599 ? result.status : 502;
      return fail(status, { code: result.code ?? 'standings_unavailable' });
    }

    return result.data;
  },
} satisfies Actions;
