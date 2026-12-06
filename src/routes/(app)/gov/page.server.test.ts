import type { Cookies } from '@sveltejs/kit';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMeLoader } from '$lib/server/me';
import { GOV_PAYLOAD, GUID_DRIVER, ME_PAYLOAD } from '../../../test/fixtures/dashboard';
import { DEFAULT_CLAIMS, TEST_SECRET, signedCharacter } from '../../../test/session-fixture';
import { actions, load } from './+page.server';

type LoadEvent = Parameters<typeof load>[0];
type ActivateEvent = Parameters<typeof actions.activateGov>[0];
type UbiEvent = Parameters<typeof actions.toggleUbi>[0];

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

describe('/gov page server load and actions', () => {
  it('loads gov, series, overview, and treasury with URL tab and target_date', async () => {
    vi.stubEnv('PUBLIC_API_BASE', 'https://api.test.invalid/api');
    const calls: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL | Request) => {
        const url =
          typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        calls.push(url);
        if (url.includes('/dashboard/gov/treasury')) {
          return new Response(
            JSON.stringify({
              balance: 10_000_000,
              treasury_balance: 10_000_000,
              reserves_balance: 2_000_000,
              surplus: 50_000,
              total_income: 100_000,
              total_expenses: 50_000,
              nirc_amount: 0,
              wealth_tax_collected: 0,
              date_start: '2026-11-29',
              date_end: '2026-11-29',
              days: 1,
              is_snapshot: true,
              income: { total: 100_000, breakdown: {} },
              expenses: { total: 50_000, breakdown: {} },
              trend: {
                labels: ['2026-11-29'],
                income: {},
                expenses: {},
                surplus: [50_000],
                treasury_balance: [10_000_000],
                reserves_balance: [2_000_000],
              },
              archive: [],
              top_donors: [],
              ministry_term: null,
              recent_elections: [],
            }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          );
        }
        if (url.includes('/dashboard/gov/overview')) {
          return new Response(
            JSON.stringify({
              character_guid: GUID_DRIVER,
              character_name: 'TestDriver',
              is_gov_employee: true,
              gov_employee_level: 3,
              gov_employee_until: null,
              gov_employee_contributions: 1_200_000,
              rank: 2,
              total_ranked: 10,
              top_10: [],
              reject_ubi: false,
              driver_level: 200,
              ubi_multiplier: 1,
              treasury_balance: 10_000_000,
              treasury_floor: 5_000_000,
              ubi_active: true,
              ubi_scale: 1,
              activity_scale: 1,
              salary_multiplier: 2,
              gov_salary_multiplier: 2,
              is_police_on_duty: false,
              estimated_active_payout: 6000,
              estimated_afk_payout: 2000,
              ubi_payouts: [],
              ubi_30d_total: 0,
            }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          );
        }
        if (url.includes('/dashboard/series')) {
          return new Response(JSON.stringify({ metric: 'gov', days: 90, points: [] }), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          });
        }
        return new Response(JSON.stringify(GOV_PAYLOAD), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }),
    );

    const result = (await load({
      locals: { session: SESSION, me: createMeLoader({ session: SESSION }) },
      parent: async () => ({ selectedCharacter: { guid: GUID_DRIVER, name: 'TestDriver' } }),
      url: new URL('http://localhost/gov?tab=treasury&days=90&target_date=2026-11-29'),
    } as unknown as LoadEvent)) as Record<string, unknown>;

    expect(result.tab).toBe('treasury');
    expect(result.days).toBe(90);
    expect(result.targetDate).toBe('2026-11-29');
    expect(calls.some((u) => u.includes('/dashboard/gov/treasury?target_date=2026-11-29'))).toBe(
      true,
    );
  });

  it('activateGov and toggleUbi actions post to backend endpoints with selected character GUID', async () => {
    vi.stubEnv('PUBLIC_API_BASE', 'https://api.test.invalid/api');
    vi.stubEnv('SESSION_SECRET', TEST_SECRET);
    const posted: { url: string; body: unknown }[] = [];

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
        posted.push({ url, body: init?.body ? JSON.parse(String(init.body)) : null });
        if (url.endsWith('/dashboard/gov/activate')) {
          return new Response(
            JSON.stringify({
              status: 'activated',
              character_guid: GUID_DRIVER,
              level: 3,
              until: '2026-12-08T00:00:00Z',
              tag_deferred: true,
            }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          );
        }
        return new Response(
          JSON.stringify({
            status: 'ok',
            character_guid: GUID_DRIVER,
            reject_ubi: true,
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }),
    );

    const activateOut = await actions.activateGov({
      cookies: makeCookies(),
      locals: { session: SESSION, me: createMeLoader({ session: SESSION }) },
    } as unknown as ActivateEvent);
    expect(activateOut).toEqual({
      action: 'activateGov',
      activateResult: {
        status: 'activated',
        character_guid: GUID_DRIVER,
        level: 3,
        until: '2026-12-08T00:00:00Z',
        tag_deferred: true,
      },
    });

    const formData = new FormData();
    formData.set('reject_ubi', 'true');
    const ubiOut = await actions.toggleUbi({
      cookies: makeCookies(),
      locals: { session: SESSION, me: createMeLoader({ session: SESSION }) },
      request: new Request('http://localhost/gov?/toggleUbi', { method: 'POST', body: formData }),
    } as unknown as UbiEvent);
    expect(ubiOut).toEqual({
      action: 'toggleUbi',
      ubiResult: {
        status: 'ok',
        character_guid: GUID_DRIVER,
        reject_ubi: true,
      },
    });
    expect(posted).toEqual([
      {
        url: 'https://api.test.invalid/api/dashboard/gov/activate',
        body: { character_guid: GUID_DRIVER },
      },
      {
        url: 'https://api.test.invalid/api/dashboard/character/ubi',
        body: { character_guid: GUID_DRIVER, reject_ubi: true },
      },
    ]);
  });
});
