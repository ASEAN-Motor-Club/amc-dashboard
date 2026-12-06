import { fail } from '@sveltejs/kit';
import { eventsEndpoints } from '$lib/api/endpoints';
import type {
  EventControlAction,
  EventControlResponse,
  EventDetailResponse,
  EventLegalityResponse,
  EventStandingsResponse,
} from '$lib/api/types/events';
import { isValidEventId } from '$lib/components/events/eventFormat';
import { characterPath, dashboardFetch, dashboardRequest } from '$lib/server/api';
import { selectedCharacterGuid } from '$lib/server/character';
import type { Actions, PageServerLoad } from './$types';

const VALID_ACTIONS = new Set<EventControlAction>(['setup', 'countdown', 'grid', 'staggered']);

function parseControlAction(raw: FormDataEntryValue | null): EventControlAction | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().toLowerCase() as EventControlAction;
  return VALID_ACTIONS.has(trimmed) ? trimmed : null;
}

export const load: PageServerLoad = async ({ locals, params, parent }) => {
  const { selectedCharacter, capabilities } = await parent();
  const eventId = isValidEventId(params.id);
  if (eventId === null) {
    return {
      invalidId: true as const,
      forbidden: false,
      eventId: null,
      detail: null,
      standings: null,
      selectedCharacter,
      capabilities,
    };
  }

  const guid = selectedCharacter?.guid ?? null;
  const [detail, standings] = await Promise.all([
    dashboardFetch<EventDetailResponse>(
      characterPath(eventsEndpoints.detail(eventId), guid),
      locals,
    ),
    dashboardFetch<EventStandingsResponse>(eventsEndpoints.standings(eventId), locals),
  ]);

  const forbidden =
    detail.state === 'ok'
      ? !detail.data.can_control && !capabilities?.admin
      : !(capabilities?.event_staff || capabilities?.admin);

  return {
    invalidId: false as const,
    forbidden,
    eventId,
    detail: forbidden ? null : detail,
    standings: forbidden ? null : standings,
    selectedCharacter,
    capabilities,
  };
};

export const actions = {
  control: async ({ cookies, locals, params, request }) => {
    if (!locals.session) return fail(401, { code: 'unauthorized' });
    const eventId = isValidEventId(params.id);
    if (eventId === null) return fail(404, { code: 'not_found' });

    const form = await request.formData().catch(() => new FormData());
    const action = parseControlAction(form.get('action'));
    if (!action) {
      return fail(422, { code: 'invalid_action' });
    }

    const guid = await selectedCharacterGuid(locals, cookies);
    const body: Record<string, unknown> = {
      character_guid: guid,
    };

    if (action === 'countdown') {
      const rawSeconds = form.get('countdown_seconds');
      const parsed = rawSeconds === null || rawSeconds === '' ? 5 : Number(rawSeconds);
      if (!Number.isInteger(parsed) || parsed < 3 || parsed > 30) {
        return fail(422, { code: 'invalid_countdown_seconds', action });
      }
      body.countdown_seconds = parsed;
    } else if (action === 'staggered') {
      const rawDelay = form.get('stagger_delay_seconds');
      if (rawDelay !== null && rawDelay !== '') {
        const parsed = Number(rawDelay);
        if (!Number.isFinite(parsed) || parsed < 1 || parsed > 60) {
          return fail(422, { code: 'invalid_stagger_delay', action });
        }
        body.stagger_delay_seconds = parsed;
      }
    } else if (action === 'grid') {
      const rawGridId = form.get('grid_event_id');
      if (typeof rawGridId === 'string' && rawGridId.trim() !== '') {
        body.grid_event_id = rawGridId.trim();
      }
    }

    const result = await dashboardRequest<EventControlResponse>(
      eventsEndpoints.control(eventId, action),
      locals,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      },
    );

    if (result.state === 'unauthorized') return fail(401, { code: 'unauthorized' });
    if (result.state !== 'ok') {
      const status = result.status >= 400 && result.status <= 599 ? result.status : 502;
      return fail(status, { code: result.code ?? 'control_failed', action });
    }

    return result.data;
  },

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
