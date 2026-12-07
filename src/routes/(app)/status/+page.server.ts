import { parseStatusHours } from '$lib/components/tools/toolsFormat';
import type {
  ActivePlayer,
  ActiveWorldEvent,
  LiveGameEventSummary,
  ServerStatusSample,
} from '$lib/components/tools/types';
import { dashboardFetch } from '$lib/server/api';
import { getEnv } from '../../../env';
import type { PageServerLoad } from './$types';

const PUBLIC_FETCH_TIMEOUT_MS = 8_000;

type PublicFetchOutcome<T> =
  { state: 'ok'; data: T } | { state: 'empty' } | { state: 'error'; status: number };

async function fetchPublic<T>(path: string): Promise<PublicFetchOutcome<T>> {
  let response: Response;
  try {
    response = await fetch(`${getEnv().PUBLIC_API_BASE}${path}`, {
      signal: AbortSignal.timeout(PUBLIC_FETCH_TIMEOUT_MS),
    });
  } catch {
    return { state: 'error', status: 502 };
  }

  if (response.status === 204) {
    return { state: 'empty' };
  }
  if (!response.ok) {
    return { state: 'error', status: response.status };
  }
  try {
    return { state: 'ok', data: (await response.json()) as T };
  } catch {
    return { state: 'error', status: 502 };
  }
}

export const load: PageServerLoad = async ({ locals, url }) => {
  const hours = parseStatusHours(url.searchParams.get('hours'));

  const [latestStatus, history, players, activeEventsRaw, dashboardEvents] = await Promise.all([
    fetchPublic<ServerStatusSample>('/v1/server/status/'),
    fetchPublic<ServerStatusSample[]>(`/v1/server/status/history/?hours=${hours}&limit=96`),
    fetchPublic<ActivePlayer[]>('/players/'),
    fetchPublic<{ active_events?: ActiveWorldEvent[] }>('/active_events'),
    locals.session
      ? dashboardFetch<{ live?: LiveGameEventSummary[] }>(
          '/dashboard/events?live_only=true',
          locals,
        )
      : Promise.resolve(null),
  ]);

  const activeEvents: PublicFetchOutcome<ActiveWorldEvent[]> =
    activeEventsRaw.state === 'ok'
      ? {
          state: 'ok',
          data: Array.isArray(activeEventsRaw.data.active_events)
            ? activeEventsRaw.data.active_events
            : [],
        }
      : activeEventsRaw;

  const liveEvents =
    dashboardEvents && dashboardEvents.state === 'ok' && Array.isArray(dashboardEvents.data.live)
      ? dashboardEvents.data.live
      : [];

  return {
    hours,
    latestStatus,
    history,
    players,
    activeEvents,
    liveEvents,
  };
};
