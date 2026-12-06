import { afterEach, describe, expect, it, vi } from 'vitest';
import { load } from './+page.server';

type LoadEvent = Parameters<typeof load>[0];

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('/economy page server load', () => {
  it('fetches all five public v1 economy endpoints and normalizes days', async () => {
    vi.stubEnv('PUBLIC_API_BASE', 'https://api.test.invalid/api');
    const urls: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL | Request) => {
        const url =
          typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        urls.push(url);
        if (url.endsWith('/v1/economy/overview/')) {
          return new Response(
            JSON.stringify({
              treasury_balance: 1000,
              total_donations_all_time: 500,
              total_subsidy_spend_all_time: 200,
              active_loan_count: 3,
              npl_count: 1,
            }),
            { status: 200 },
          );
        }
        return new Response(JSON.stringify([]), { status: 200 });
      }),
    );

    const out = (await load({
      url: new URL('http://localhost/economy?days=30'),
    } as unknown as LoadEvent)) as Record<string, unknown>;

    expect(out.days).toBe(30);
    expect(urls).toEqual([
      'https://api.test.invalid/api/v1/economy/overview/',
      'https://api.test.invalid/api/v1/economy/contributors/?days=30&limit=20',
      'https://api.test.invalid/api/v1/economy/sectors/',
      'https://api.test.invalid/api/v1/economy/depots/',
      'https://api.test.invalid/api/v1/economy/npl/',
    ]);
  });
});
