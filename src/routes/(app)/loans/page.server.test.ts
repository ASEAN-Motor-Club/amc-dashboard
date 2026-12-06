import type { Cookies } from '@sveltejs/kit';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GUID_DRIVER, ME_PAYLOAD } from '../../../test/fixtures/dashboard';
import { DEFAULT_CLAIMS, TEST_SECRET, signedCharacter } from '../../../test/session-fixture';
import { load } from './+page.server';

const SESSION = { ...DEFAULT_CLAIMS, exp: 4_102_444_800 };

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('/loans +page.server.ts load', () => {
  it('fetches /dashboard/loans scoped to selected character GUID', async () => {
    vi.stubEnv('PUBLIC_API_BASE', 'https://api.test.invalid/api');
    vi.stubEnv('SESSION_SECRET', TEST_SECRET);
    const urls: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL | Request) => {
        const url =
          typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        urls.push(url);
        if (url.endsWith('/dashboard/me')) {
          return new Response(JSON.stringify(ME_PAYLOAD), { status: 200 });
        }
        return new Response(
          JSON.stringify({
            character_guid: GUID_DRIVER,
            loan_balance: 40_000,
            max_loan: 300_000,
            max_loan_reason: null,
            credit_score: 140,
            credit_label: 'Very Good',
            repayment_rate: 0.5,
            npl: null,
            history: [],
          }),
          { status: 200 },
        );
      }),
    );

    const cookie = signedCharacter(GUID_DRIVER);
    const result = (await load({
      locals: { session: SESSION },
      cookies: {
        get: (n: string) => (n === cookie.name ? cookie.value : undefined),
      } as unknown as Cookies,
      parent: async () => ({
        selectedCharacter: ME_PAYLOAD.characters[0]!,
      }),
    } as unknown as Parameters<typeof load>[0])) as {
      loans: { state: string; data: { loan_balance: number } };
    };

    expect(result.loans.state).toBe('ok');
    expect(result.loans.data.loan_balance).toBe(40_000);
    expect(urls.some((u) => u.includes(`/dashboard/loans?character_guid=${GUID_DRIVER}`))).toBe(
      true,
    );
  });
});
