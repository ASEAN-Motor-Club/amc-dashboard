import { afterEach, describe, expect, it, vi } from 'vitest';
import { load as loadList } from './+page.server';
import { load as loadDetail } from './[id]/+page.server';

type ListEvent = Parameters<typeof loadList>[0];
type DetailEvent = Parameters<typeof loadDetail>[0];

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('/supply-chain server loads', () => {
  it('loads supply chain event list from v1 API', async () => {
    vi.stubEnv('PUBLIC_API_BASE', 'https://api.test.invalid/api');
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            JSON.stringify([
              {
                id: 7,
                name: 'Harbor Mobilization',
                start_at: '2026-12-01T00:00:00Z',
                end_at: '2026-12-10T00:00:00Z',
                is_active: true,
              },
            ]),
            { status: 200 },
          ),
      ),
    );

    const out = (await loadList({} as unknown as ListEvent)) as {
      events: { state: string; data: unknown[] };
    };
    expect(out.events.state).toBe('ok');
    expect(out.events.data).toHaveLength(1);
  });

  it('loads supply chain event detail and leaderboard and throws 404 on invalid id', async () => {
    vi.stubEnv('PUBLIC_API_BASE', 'https://api.test.invalid/api');
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL | Request) => {
        const url =
          typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        if (url.endsWith('/leaderboard/')) {
          return new Response(
            JSON.stringify([{ character_id: 1, character_name: 'Alice', total_quantity: 40 }]),
            {
              status: 200,
            },
          );
        }
        return new Response(
          JSON.stringify({
            id: 7,
            name: 'Harbor Mobilization',
            description: 'Deliver steel',
            start_at: '2026-12-01T00:00:00Z',
            end_at: '2026-12-10T00:00:00Z',
            reward_per_item: 500,
            is_active: true,
            objectives: [],
          }),
          { status: 200 },
        );
      }),
    );

    const out = (await loadDetail({ params: { id: '7' } } as unknown as DetailEvent)) as {
      event: { state: string; data: { id: number } };
      leaderboard: { state: string; data: unknown[] };
    };
    expect(out.event.state).toBe('ok');
    expect(out.event.data.id).toBe(7);
    expect(out.leaderboard.state).toBe('ok');
    expect(out.leaderboard.data).toHaveLength(1);

    await expect(
      loadDetail({ params: { id: 'not-a-number' } } as unknown as DetailEvent),
    ).rejects.toMatchObject({ status: 404 });
  });
});
