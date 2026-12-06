import { randomUUID } from 'node:crypto';
import { fail } from '@sveltejs/kit';
import { eventsEndpoints, rescueEndpoints } from '$lib/api/endpoints';
import type {
  ChampionshipPersonalStanding,
  ChampionshipSummary,
  ChampionshipTeamStanding,
  EventListResponse,
} from '$lib/api/types/events';
import { isValidEventId, parseEventsTab } from '$lib/components/events/eventFormat';
import { characterPath, dashboardFetch, dashboardRequest } from '$lib/server/api';
import { selectedCharacterGuid } from '$lib/server/character';
import { getEnv } from '../../../env';
import type { Actions, PageServerLoad } from './$types';

const PUBLIC_FETCH_TIMEOUT_MS = 5_000;

async function fetchPublicJson<T>(path: string): Promise<T | null> {
  try {
    const response = await fetch(`${getEnv().PUBLIC_API_BASE}${path}`, {
      signal: AbortSignal.timeout(PUBLIC_FETCH_TIMEOUT_MS),
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

async function fetchChampionshipStandings(championshipId: number): Promise<{
  personalStandings: ChampionshipPersonalStanding[];
  teamStandings: ChampionshipTeamStanding[];
}> {
  const [personal, team] = await Promise.all([
    fetchPublicJson<ChampionshipPersonalStanding[]>(
      `/championships/${championshipId}/personal_standings/`,
    ),
    fetchPublicJson<ChampionshipTeamStanding[]>(`/championships/${championshipId}/team_standings/`),
  ]);
  return {
    personalStandings: Array.isArray(personal) ? personal : [],
    teamStandings: Array.isArray(team) ? team : [],
  };
}

export const load: PageServerLoad = async ({ locals, parent, url }) => {
  const { selectedCharacter } = await parent();
  const guid = selectedCharacter?.guid ?? null;
  const tab = parseEventsTab(url.searchParams.get('tab'));

  const [events, publicChampionships] = await Promise.all([
    dashboardFetch<EventListResponse>(characterPath(eventsEndpoints.list(), guid), locals),
    fetchPublicJson<ChampionshipSummary[]>('/championships_list/'),
  ]);

  const championships: ChampionshipSummary[] =
    Array.isArray(publicChampionships) && publicChampionships.length > 0
      ? publicChampionships
      : events.state === 'ok'
        ? (events.data.championships ?? [])
        : [];

  const requestedChampId = isValidEventId(url.searchParams.get('championship') ?? undefined);
  const selectedChampionshipId =
    requestedChampId !== null && championships.some((c) => c.id === requestedChampId)
      ? requestedChampId
      : (championships[0]?.id ?? null);

  let personalStandings: ChampionshipPersonalStanding[] = [];
  let teamStandings: ChampionshipTeamStanding[] = [];
  if (selectedChampionshipId !== null && (tab === 'championships' || requestedChampId !== null)) {
    const standings = await fetchChampionshipStandings(selectedChampionshipId);
    personalStandings = standings.personalStandings;
    teamStandings = standings.teamStandings;
  }

  return {
    tab,
    events,
    championships,
    selectedChampionshipId,
    personalStandings,
    teamStandings,
    selectedCharacter,
  };
};

export const actions = {
  repair: async ({ cookies, locals, request }) => {
    if (!locals.session) return fail(401, { code: 'unauthorized' });

    const form = await request.formData().catch(() => new FormData());
    const eventIdRaw = form.get('event_id');
    const eventId = typeof eventIdRaw === 'string' ? isValidEventId(eventIdRaw) : null;
    const guid = await selectedCharacterGuid(locals, cookies);

    const result = await dashboardRequest<{ status: string }>(rescueEndpoints.repair(), locals, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'Idempotency-Key': randomUUID(),
      },
      body: JSON.stringify({ character_guid: guid }),
    });

    if (result.state === 'unauthorized') return fail(401, { code: 'unauthorized', eventId });
    if (result.state !== 'ok') {
      const status = result.status >= 400 && result.status <= 599 ? result.status : 502;
      return fail(status, {
        code: result.code ?? 'repair_failed',
        eventId,
      });
    }

    return {
      status: result.data.status ?? 'ok',
      eventId,
    };
  },

  championshipStandings: async ({ locals, request }) => {
    if (!locals.session) return fail(401, { code: 'unauthorized' });

    const form = await request.formData().catch(() => new FormData());
    const rawId = form.get('championship_id');
    const championshipId = typeof rawId === 'string' ? isValidEventId(rawId) : null;
    if (championshipId === null) {
      return fail(400, { code: 'invalid_championship' });
    }

    const standings = await fetchChampionshipStandings(championshipId);
    return {
      championshipId,
      ...standings,
    };
  },
} satisfies Actions;
