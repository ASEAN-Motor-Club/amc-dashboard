import { afterEach, describe, expect, it, vi } from 'vitest';
import { powerEndpoints } from '$lib/api/endpoints/power';
import { travelEndpoints } from '$lib/api/endpoints/travel';
import {
  actions as powerActions,
  load as powerLoad,
} from '../../../routes/(app)/power/+page.server';
import { load as statusLoad } from '../../../routes/(app)/status/+page.server';
import { GET as statusHistoryGet } from '../../../routes/(app)/status/history/+server';
import {
  actions as travelActions,
  load as travelLoad,
} from '../../../routes/(app)/travel/+page.server';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

function makeLocals(jwt = 'test-jwt') {
  return {
    session: { jwt, sub: '1', name: 'Tester', avatar: null, member: true },
    me: async () => ({ state: 'ok', data: { characters: [] } }),
  };
}

describe('power, travel, and status server loaders/actions', () => {
  it('builds power and travel endpoint URLs cleanly', () => {
    expect(powerEndpoints.vehicles('tuscan')).toBe('/dashboard/power/vehicles?q=tuscan');
    expect(
      powerEndpoints.setup({
        vehicle: 'Tuscan',
        engine: 'SmallBlock_240HP',
        intake: '201',
        turbo: 'Turbocharger_Stage1',
        include_curve: true,
      }),
    ).toContain('include_curve=true');
    expect(powerEndpoints.recommend({ target_class: 'TT-270', branch: 'na' })).toBe(
      '/dashboard/power/recommend?target_class=TT-270&branch=na',
    );
    expect(travelEndpoints.points('CHAR01')).toBe('/dashboard/travel/points?character_guid=CHAR01');
    expect(travelEndpoints.teleport()).toBe('/dashboard/teleport');
  });

  it('loads power page data and initial setup from backend', async () => {
    vi.stubEnv('PUBLIC_API_BASE', 'https://api.test.invalid/api');
    const seen: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL | Request) => {
        const url =
          typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        seen.push(url);
        if (url.includes('/dashboard/power/vehicles')) {
          return new Response(JSON.stringify({ vehicles: [], classes: [] }), { status: 200 });
        }
        if (url.includes('/dashboard/power/parts')) {
          return new Response(
            JSON.stringify({
              vehicle: 'Tuscan',
              vehicle_name: 'Tuscan',
              default_engine: 'SmallBlock_240HP',
              chassis_kg: null,
              parts: [],
              engines: [],
              intakes: [],
              turbochargers: [],
              provenance: { model_version: '1.1.0', data_version: '2026.11.1' },
            }),
            { status: 200 },
          );
        }
        if (url.includes('/dashboard/power/version')) {
          return new Response(
            JSON.stringify({
              model_version: '1.1.0',
              data_version: '2026.11.1',
              generated: '2026-11-20',
              validation: {},
              validation_integra: {},
              sources: {},
            }),
            { status: 200 },
          );
        }
        if (url.includes('/dashboard/power/setup')) {
          return new Response(
            JSON.stringify({
              vehicle: 'Tuscan',
              vehicle_name: 'Tuscan',
              engine_part: 'SmallBlock_240HP',
              engine_asset: 'FordSmalBlock302_V8_5L_240HP',
              intake_part: null,
              turbo_part: null,
              fuel: 'Petrol',
              is_ev: false,
              max_rpm: 6500,
              hp: 238.6,
              peak_power_kw: 177.9,
              peak_power_rpm: 6000,
              peak_torque_nm: 320.0,
              peak_torque_rpm: 4000,
              engine_mass_kg: 180,
              chassis_kg: null,
              parts_kg: 180,
              weight_kg: 180,
              power_to_weight: null,
              cost: 10000,
              model_version: '1.1.0',
              data_version: '2026.11.1',
              curve_points: [],
            }),
            { status: 200 },
          );
        }
        return new Response('{}', { status: 404 });
      }),
    );

    const out = (await powerLoad({
      locals: makeLocals(),
      url: new URL('http://localhost/power'),
    } as unknown as Parameters<typeof powerLoad>[0])) as {
      initialSetup: { hp: number } | null;
    };

    expect(out.initialSetup?.hp).toBe(238.6);
    expect(seen.some((u) => u.includes('/dashboard/power/setup'))).toBe(true);
  });

  it('submits power setup and recommend actions cleanly', async () => {
    vi.stubEnv('PUBLIC_API_BASE', 'https://api.test.invalid/api');
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL | Request) => {
        const url =
          typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        if (url.includes('/dashboard/power/setup')) {
          return new Response(JSON.stringify({ engine_part: 'SmallBlock_240HP', hp: 293.2 }), {
            status: 200,
          });
        }
        if (url.includes('/dashboard/power/recommend')) {
          return new Response(
            JSON.stringify({ target_hp: 300, target_class: null, tolerance: 4, results: [] }),
            { status: 200 },
          );
        }
        return new Response('{}', { status: 404 });
      }),
    );

    const setupFd = new FormData();
    setupFd.set('engine', 'SmallBlock_240HP');
    const setupRes = (await powerActions.setup({
      locals: makeLocals(),
      request: new Request('http://localhost/power?/setup', { method: 'POST', body: setupFd }),
    } as unknown as Parameters<typeof powerActions.setup>[0])) as {
      success: boolean;
      setup: { hp: number };
    };
    expect(setupRes.success).toBe(true);
    expect(setupRes.setup.hp).toBe(293.2);

    const recFd = new FormData();
    recFd.set('target_mode', 'hp');
    recFd.set('target_hp', '300');
    const recRes = (await powerActions.recommend({
      locals: makeLocals(),
      request: new Request('http://localhost/power?/recommend', { method: 'POST', body: recFd }),
    } as unknown as Parameters<typeof powerActions.recommend>[0])) as {
      success: boolean;
      recommend: { target_hp: number };
    };
    expect(recRes.success).toBe(true);
    expect(recRes.recommend.target_hp).toBe(300);
  });

  it('loads travel points and posts teleport via server action', async () => {
    vi.stubEnv('PUBLIC_API_BASE', 'https://api.test.invalid/api');
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL | Request) => {
        const url =
          typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        if (url.includes('/dashboard/travel/points')) {
          return new Response(
            JSON.stringify({
              character_guid: 'CHAR01',
              character_name: 'Runner',
              online: true,
              rp_mode: false,
              teleport_locked: false,
              block_reason: null,
              cooldown_remaining_seconds: 0,
              can_teleport: true,
              points: [{ name: 'Plaza', x: 1, y: 2, z: 3, distance_km: 1.5, restricted: false }],
            }),
            { status: 200 },
          );
        }
        if (url.includes('/dashboard/teleport')) {
          return new Response(
            JSON.stringify({
              status: 'teleported',
              point_name: 'Plaza',
              x: 1,
              y: 2,
              z: 3,
              cooldown_remaining_seconds: 15,
            }),
            { status: 200 },
          );
        }
        return new Response('{}', { status: 404 });
      }),
    );

    const loaded = (await travelLoad({
      locals: makeLocals(),
      parent: async () => ({ selectedCharacter: { guid: 'CHAR01', name: 'Runner' } }),
    } as unknown as Parameters<typeof travelLoad>[0])) as {
      travel: { state: string; data: { points: { name: string }[] } };
    };
    expect(loaded.travel.state).toBe('ok');
    expect(loaded.travel.data.points[0]?.name).toBe('Plaza');

    const fd = new FormData();
    fd.set('point_name', 'Plaza');
    const tpRes = (await travelActions.teleport({
      cookies: { get: () => undefined },
      locals: makeLocals(),
      request: new Request('http://localhost/travel?/teleport', { method: 'POST', body: fd }),
    } as unknown as Parameters<typeof travelActions.teleport>[0])) as {
      success: boolean;
      point_name: string;
    };
    expect(tpRes.success).toBe(true);
    expect(tpRes.point_name).toBe('Plaza');
  });

  it('loads server status, handles 204 empty state, and degrades roster errors cleanly', async () => {
    vi.stubEnv('PUBLIC_API_BASE', 'https://api.test.invalid/api');
    const seen: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL | Request) => {
        const url =
          typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        seen.push(url);
        if (url.endsWith('/v1/server/status/')) {
          return new Response(null, { status: 204 });
        }
        if (url.includes('/v1/server/status/history/')) {
          return new Response(JSON.stringify([]), { status: 200 });
        }
        if (url.endsWith('/players/')) {
          return new Response('down', { status: 503 });
        }
        if (url.endsWith('/active_events')) {
          return new Response(JSON.stringify({ active_events: [] }), { status: 200 });
        }
        if (url.includes('/dashboard/events')) {
          return new Response(
            JSON.stringify({ live: [{ id: 1, name: 'GP', state_label: 'Live' }] }),
            {
              status: 200,
            },
          );
        }
        return new Response('{}', { status: 404 });
      }),
    );

    const out = (await statusLoad({
      locals: { session: null, me: async () => ({ state: 'unauthorized' }) },
      url: new URL('http://localhost/status?hours=6'),
    } as unknown as Parameters<typeof statusLoad>[0])) as {
      hours: number;
      latestStatus: { state: string };
      players: { state: string; status: number };
      activeEvents: { state: string; data: unknown[] };
    };

    expect(out.hours).toBe(6);
    expect(out.latestStatus.state).toBe('empty');
    expect(out.players).toEqual({ state: 'error', status: 503 });
    expect(out.activeEvents).toEqual({ state: 'ok', data: [] });
    expect(seen).toContain(
      'https://api.test.invalid/api/v1/server/status/history/?hours=6&limit=96',
    );

    const authed = (await statusLoad({
      locals: makeLocals(),
      url: new URL('http://localhost/status?hours=72'),
    } as unknown as Parameters<typeof statusLoad>[0])) as {
      hours: number;
      liveEvents: { id: number; name: string }[];
    };
    expect(authed.hours).toBe(72);
    expect(authed.liveEvents).toEqual([{ id: 1, name: 'GP', state_label: 'Live' }]);
    expect(seen).toContain('https://api.test.invalid/api/dashboard/events?live_only=true');
  });

  it('proxies /status/history with validated hours, limit=96, and matching error statuses', async () => {
    vi.stubEnv('PUBLIC_API_BASE', 'https://api.test.invalid/api');
    const seen: string[] = [];
    let mode: 'ok' | 'empty' | 'error' | 'throw' = 'ok';

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL | Request) => {
        const url =
          typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        seen.push(url);
        if (mode === 'throw') throw new Error('network down');
        if (mode === 'empty') return new Response(null, { status: 204 });
        if (mode === 'error') return new Response('unavailable', { status: 503 });
        return new Response(
          JSON.stringify([
            {
              timestamp: '2026-12-06T12:00:00Z',
              num_players: 4,
              fps: 30,
              used_memory: 1024,
              fd_total: 100,
              fd_max_num: 50,
            },
          ]),
          { status: 200 },
        );
      }),
    );

    const okRes = await statusHistoryGet({
      url: new URL('http://localhost/status/history?hours=72'),
    } as unknown as Parameters<typeof statusHistoryGet>[0]);
    expect(okRes.status).toBe(200);
    expect(await okRes.json()).toHaveLength(1);
    expect(seen[0]).toBe(
      'https://api.test.invalid/api/v1/server/status/history/?hours=72&limit=96',
    );

    const invalidHoursRes = await statusHistoryGet({
      url: new URL('http://localhost/status/history?hours=999'),
    } as unknown as Parameters<typeof statusHistoryGet>[0]);
    expect(invalidHoursRes.status).toBe(200);
    expect(seen[1]).toBe(
      'https://api.test.invalid/api/v1/server/status/history/?hours=24&limit=96',
    );

    mode = 'empty';
    const emptyRes = await statusHistoryGet({
      url: new URL('http://localhost/status/history?hours=6'),
    } as unknown as Parameters<typeof statusHistoryGet>[0]);
    expect(emptyRes.status).toBe(200);
    expect(await emptyRes.json()).toEqual([]);

    mode = 'error';
    const errRes = await statusHistoryGet({
      url: new URL('http://localhost/status/history?hours=6'),
    } as unknown as Parameters<typeof statusHistoryGet>[0]);
    expect(errRes.status).toBe(503);

    mode = 'throw';
    const throwRes = await statusHistoryGet({
      url: new URL('http://localhost/status/history?hours=6'),
    } as unknown as Parameters<typeof statusHistoryGet>[0]);
    expect(throwRes.status).toBe(502);
  });
});
