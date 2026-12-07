import type { Cookies } from '@sveltejs/kit';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMeLoader } from '$lib/server/me';
import { GUID_DRIVER, ME_PAYLOAD } from '../../../test/fixtures/dashboard';
import { DEFAULT_CLAIMS, TEST_SECRET, signedCharacter } from '../../../test/session-fixture';
import {
  actions as eventsActions,
  load as eventsLoad,
} from '../../../routes/(app)/events/+page.server';
import {
  actions as detailActions,
  load as detailLoad,
} from '../../../routes/(app)/events/[id]/+page.server';
import { load as scheduledDetailLoad } from '../../../routes/(app)/events/scheduled/[id]/+page.server';
import {
  formatGapMs,
  formatRaceTime,
  formatRelativeCountdown,
  isValidEventId,
  parseEventsTab,
  repairErrorMessage,
  scheduledStatusBadgeTone,
  scheduledStatusLabel,
} from './eventFormat';

const SESSION = { ...DEFAULT_CLAIMS, exp: 4_102_444_800 };

function makeCookies(): Cookies {
  const cookie = signedCharacter(GUID_DRIVER);
  return {
    get: (name: string) => (name === cookie.name ? cookie.value : undefined),
  } as unknown as Cookies;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('eventFormat helpers', () => {
  it('parses valid event tabs and falls back to club', () => {
    expect(parseEventsTab('club')).toBe('club');
    expect(parseEventsTab('live')).toBe('live');
    expect(parseEventsTab('upcoming')).toBe('club');
    expect(parseEventsTab('past')).toBe('past');
    expect(parseEventsTab('championships')).toBe('championships');
    expect(parseEventsTab('bogus')).toBe('club');
    expect(parseEventsTab(null)).toBe('club');
  });

  it('maps scheduled event statuses to tones and labels', () => {
    expect(scheduledStatusBadgeTone('active')).toBe('ok');
    expect(scheduledStatusBadgeTone('upcoming')).toBe('info');
    expect(scheduledStatusBadgeTone('completed')).toBe('neutral');
    expect(scheduledStatusLabel('active')).toBe('Happening Now');
    expect(scheduledStatusLabel('upcoming')).toBe('Upcoming');
    expect(scheduledStatusLabel('completed')).toBe('Completed');
  });

  it('validates positive integer event ids', () => {
    expect(isValidEventId('42')).toBe(42);
    expect(isValidEventId('0')).toBeNull();
    expect(isValidEventId('-1')).toBeNull();
    expect(isValidEventId('abc')).toBeNull();
    expect(isValidEventId(undefined)).toBeNull();
  });

  it('formats race times and gaps cleanly', () => {
    expect(formatRaceTime(null)).toBe('—');
    expect(formatRaceTime(42.5)).toBe('42.500s');
    expect(formatRaceTime(83.456)).toBe('1:23.456');
    expect(formatRaceTime(3661.005)).toBe('1:01:01.005');

    expect(formatGapMs(0, 1)).toBe('Leader');
    expect(formatGapMs(350, 2)).toBe('+0.350s');
    expect(formatGapMs(65_250, 3)).toBe('+1:05.250');
    expect(formatGapMs(null, 4)).toBe('—');
  });

  it('formats relative countdowns', () => {
    const now = Date.UTC(2026, 11, 6, 12, 0, 0);
    expect(formatRelativeCountdown('2026-12-06T11:59:00Z', now)).toBe('Starting now');
    expect(formatRelativeCountdown('2026-12-06T12:25:00Z', now)).toBe('Starts in 25m');
    expect(formatRelativeCountdown('2026-12-06T14:15:00Z', now)).toBe('Starts in 2h 15m');
    expect(formatRelativeCountdown('2026-12-08T15:00:00Z', now)).toBe('Starts in 2d 3h');
  });

  it('maps repair error codes to player-facing copy', () => {
    expect(repairErrorMessage('offline')).toContain('online');
    expect(repairErrorMessage('no_vehicle')).toContain('vehicle');
    expect(repairErrorMessage('unknown')).toContain('try again');
  });
});

describe('/events and /events/[id] server loads and actions', () => {
  it('loads events hub and championship standings', async () => {
    vi.stubEnv('PUBLIC_API_BASE', 'https://api.test.invalid/api');
    vi.stubEnv('SESSION_SECRET', TEST_SECRET);
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL | Request) => {
        const url =
          typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        if (url.includes('/dashboard/events')) {
          return new Response(
            JSON.stringify({ live: [], upcoming: [], past: [], championships: [] }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          );
        }
        if (url.endsWith('/championships_list/')) {
          return new Response(
            JSON.stringify([
              { id: 7, name: 'Jeju Trophy', description: '', discord_thread_id: null },
            ]),
            { status: 200, headers: { 'content-type': 'application/json' } },
          );
        }
        if (url.endsWith('/championships/7/personal_standings/')) {
          return new Response(
            JSON.stringify([{ total_points: 50, player_id: '1', character_name: 'Alpha' }]),
            { status: 200, headers: { 'content-type': 'application/json' } },
          );
        }
        if (url.endsWith('/championships/7/team_standings/')) {
          return new Response(
            JSON.stringify([{ total_points: 80, team_id: 2, team_tag: 'AMC', team_name: 'AMC' }]),
            { status: 200, headers: { 'content-type': 'application/json' } },
          );
        }
        return new Response('{}', { status: 404 });
      }),
    );

    const data = (await eventsLoad({
      locals: { session: SESSION, me: createMeLoader({ session: SESSION }) },
      parent: async () => ({ selectedCharacter: { guid: GUID_DRIVER, name: 'Alpha' } }),
      url: new URL('http://localhost/events?tab=championships'),
    } as Parameters<typeof eventsLoad>[0])) as Record<string, unknown>;

    expect(data.tab).toBe('championships');
    expect(data.selectedChampionshipId).toBe(7);
    expect(data.personalStandings).toHaveLength(1);
    expect(data.teamStandings).toHaveLength(1);
  });

  it('posts repair action with selected character_guid and idempotency key', async () => {
    vi.stubEnv('PUBLIC_API_BASE', 'https://api.test.invalid/api');
    vi.stubEnv('SESSION_SECRET', TEST_SECRET);
    const seenRequests: { url: string; headers: Headers; body: string | undefined }[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
        const url =
          typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        if (url.endsWith('/dashboard/me')) {
          return new Response(JSON.stringify(ME_PAYLOAD), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          });
        }
        seenRequests.push({
          url,
          headers: new Headers(init?.headers),
          body: typeof init?.body === 'string' ? init.body : undefined,
        });
        return new Response(JSON.stringify({ status: 'ok' }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }),
    );

    const form = new FormData();
    form.set('event_id', '12');
    const result = (await eventsActions.repair({
      cookies: makeCookies(),
      locals: { session: SESSION, me: createMeLoader({ session: SESSION }) },
      request: new Request('http://localhost/events?/repair', { method: 'POST', body: form }),
    } as Parameters<typeof eventsActions.repair>[0])) as { status: string; eventId: number };

    expect(result).toEqual({ status: 'ok', eventId: 12 });
    expect(seenRequests).toHaveLength(1);
    expect(seenRequests[0]?.url).toContain('/dashboard/assistance/repair');
    expect(seenRequests[0]?.headers.get('Idempotency-Key')).toBeTruthy();
    expect(JSON.parse(seenRequests[0]?.body ?? '{}')).toEqual({
      character_guid: GUID_DRIVER,
    });
  });

  it('handles invalid event id on detail load and legality toggle action', async () => {
    vi.stubEnv('PUBLIC_API_BASE', 'https://api.test.invalid/api');
    vi.stubEnv('SESSION_SECRET', TEST_SECRET);

    const invalidResult = (await detailLoad({
      locals: { session: SESSION, me: createMeLoader({ session: SESSION }) },
      params: { id: 'not-a-number' },
      parent: async () => ({ selectedCharacter: { guid: GUID_DRIVER, name: 'Alpha' } }),
    } as Parameters<typeof detailLoad>[0])) as { invalidId: boolean };
    expect(invalidResult.invalidId).toBe(true);

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL | Request) => {
        const url =
          typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        if (url.endsWith('/dashboard/me')) {
          return new Response(JSON.stringify(ME_PAYLOAD), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          });
        }
        return new Response(
          JSON.stringify({
            status: 'ok',
            event_id: 5,
            race_legality: 'illegal',
            announced: true,
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }),
    );

    const form = new FormData();
    form.set('legality', 'illegal');
    form.set('announce', 'true');
    const legalityResult = (await detailActions.legality({
      cookies: makeCookies(),
      locals: { session: SESSION, me: createMeLoader({ session: SESSION }) },
      params: { id: '5' },
      request: new Request('http://localhost/events/5?/legality', {
        method: 'POST',
        body: form,
      }),
    } as Parameters<typeof detailActions.legality>[0])) as unknown as Record<string, unknown>;

    expect(legalityResult).toEqual({
      status: 'ok',
      event_id: 5,
      race_legality: 'illegal',
      announced: true,
    });
  });

  it('loads scheduled event detail and rejects invalid ids', async () => {
    vi.stubEnv('PUBLIC_API_BASE', 'https://api.test.invalid/api');
    vi.stubEnv('SESSION_SECRET', TEST_SECRET);

    const invalidResult = (await scheduledDetailLoad({
      locals: { session: SESSION, me: createMeLoader({ session: SESSION }) },
      params: { id: 'bad' },
      parent: async () => ({ selectedCharacter: { guid: GUID_DRIVER, name: 'Alpha' } }),
    } as Parameters<typeof scheduledDetailLoad>[0])) as { invalidId: boolean };
    expect(invalidResult.invalidId).toBe(true);

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL | Request) => {
        const url =
          typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        if (url.endsWith('/dashboard/events/scheduled/10')) {
          return new Response(
            JSON.stringify({
              id: 10,
              name: 'Sunday Sprint',
              status: 'completed',
              start_time: '2026-12-01T12:00:00Z',
              end_time: '2026-12-01T14:00:00Z',
              description: 'Weekly club cup.',
              time_trial: false,
              championship: null,
              tt_class: null,
              allowed_vehicle_types: ['Small'],
              discord_event_id: null,
              discord_thread_id: null,
              discord_url: null,
              race_setup: null,
              run_count: 2,
              live_run_count: 0,
              participant_count: 2,
              fastest_lap: null,
              rankings: [],
              runs: [],
            }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          );
        }
        return new Response('{}', { status: 404 });
      }),
    );

    const okResult = (await scheduledDetailLoad({
      locals: { session: SESSION, me: createMeLoader({ session: SESSION }) },
      params: { id: '10' },
      parent: async () => ({ selectedCharacter: { guid: GUID_DRIVER, name: 'Alpha' } }),
    } as Parameters<typeof scheduledDetailLoad>[0])) as {
      invalidId: boolean;
      scheduledEventId: number;
      detail: { state: string; data: { name: string } };
    };
    expect(okResult.invalidId).toBe(false);
    expect(okResult.scheduledEventId).toBe(10);
    expect(okResult.detail.state).toBe('ok');
    expect(okResult.detail.data.name).toBe('Sunday Sprint');
  });
});
