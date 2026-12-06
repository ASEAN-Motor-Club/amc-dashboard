import type { Cookies } from '@sveltejs/kit';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMeLoader } from '$lib/server/me';
import { GUID_DRIVER, ME_PAYLOAD } from '../../../test/fixtures/dashboard';
import { DEFAULT_CLAIMS, TEST_SECRET, signedCharacter } from '../../../test/session-fixture';
import {
  actions as controlActions,
  load as controlLoad,
} from '../../../routes/(app)/events/[id]/control/+page.server';
import { eventControlErrorMessage } from './eventFormat';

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

describe('event control room server load and actions', () => {
  it('flags invalid id and enforces forbidden when user cannot control event', async () => {
    vi.stubEnv('PUBLIC_API_BASE', 'https://api.test.invalid/api');
    vi.stubEnv('SESSION_SECRET', TEST_SECRET);

    const invalid = (await controlLoad({
      locals: { session: SESSION, me: createMeLoader({ session: SESSION }) },
      params: { id: 'abc' },
      parent: async () => ({
        selectedCharacter: { guid: GUID_DRIVER, name: 'Alpha' },
        capabilities: {
          admin: false,
          police_on_duty: false,
          gov_employee: false,
          event_staff: false,
        },
      }),
    } as Parameters<typeof controlLoad>[0])) as { invalidId: boolean };
    expect(invalid.invalidId).toBe(true);

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL | Request) => {
        const url =
          typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        if (url.includes('/standings')) {
          return new Response(
            JSON.stringify({
              event_id: 9,
              state: 1,
              state_label: 'Ready',
              race_legality: 'legal',
              fastest_lap: null,
              standings: [],
              updated_at: null,
            }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          );
        }
        return new Response(
          JSON.stringify({
            id: 9,
            guid: 'EV-9',
            name: 'Club Heat',
            state: 1,
            state_label: 'Ready',
            race_legality: 'legal',
            can_control: false,
            is_owner: false,
            is_participating: false,
            participants: [],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }),
    );

    const denied = (await controlLoad({
      locals: { session: SESSION, me: createMeLoader({ session: SESSION }) },
      params: { id: '9' },
      parent: async () => ({
        selectedCharacter: { guid: GUID_DRIVER, name: 'Alpha' },
        capabilities: {
          admin: false,
          police_on_duty: false,
          gov_employee: false,
          event_staff: false,
        },
      }),
    } as Parameters<typeof controlLoad>[0])) as { forbidden: boolean };
    expect(denied.forbidden).toBe(true);
  });

  it('validates control bounds and forwards valid control actions to backend', async () => {
    vi.stubEnv('PUBLIC_API_BASE', 'https://api.test.invalid/api');
    vi.stubEnv('SESSION_SECRET', TEST_SECRET);
    const seen: { url: string; body: Record<string, unknown> }[] = [];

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
        seen.push({
          url,
          body: JSON.parse(typeof init?.body === 'string' ? init.body : '{}') as Record<
            string,
            unknown
          >,
        });
        return new Response(
          JSON.stringify({
            status: 'started',
            action: 'countdown',
            event_id: 9,
            event_guid: 'EV-9',
            detail: { countdown_seconds: 10 },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }),
    );

    const badForm = new FormData();
    badForm.set('action', 'countdown');
    badForm.set('countdown_seconds', '99');
    const badResult = (await controlActions.control({
      cookies: makeCookies(),
      locals: { session: SESSION, me: createMeLoader({ session: SESSION }) },
      params: { id: '9' },
      request: new Request('http://localhost/events/9/control?/control', {
        method: 'POST',
        body: badForm,
      }),
    } as Parameters<typeof controlActions.control>[0])) as {
      status: number;
      data: { code: string };
    };
    expect(badResult.status).toBe(422);
    expect(badResult.data.code).toBe('invalid_countdown_seconds');

    const okForm = new FormData();
    okForm.set('action', 'countdown');
    okForm.set('countdown_seconds', '10');
    const okResult = await controlActions.control({
      cookies: makeCookies(),
      locals: { session: SESSION, me: createMeLoader({ session: SESSION }) },
      params: { id: '9' },
      request: new Request('http://localhost/events/9/control?/control', {
        method: 'POST',
        body: okForm,
      }),
    } as Parameters<typeof controlActions.control>[0]);

    expect(okResult).toEqual({
      status: 'started',
      action: 'countdown',
      event_id: 9,
      event_guid: 'EV-9',
      detail: { countdown_seconds: 10 },
    });
    expect(seen).toHaveLength(1);
    expect(seen[0]?.url).toContain('/dashboard/events/9/control/countdown');
    expect(seen[0]?.body).toEqual({
      character_guid: GUID_DRIVER,
      countdown_seconds: 10,
    });
  });

  it('maps event control error codes to readable messages', () => {
    expect(eventControlErrorMessage('mod_unavailable')).toContain('Mod server');
    expect(eventControlErrorMessage('invalid_countdown_seconds')).toContain('3 and 30');
    expect(eventControlErrorMessage('forbidden')).toContain('host or an admin');
  });
});
