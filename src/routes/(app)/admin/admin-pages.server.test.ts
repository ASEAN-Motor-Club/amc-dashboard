import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMeLoader } from '$lib/server/me';
import { ME_PAYLOAD } from '../../../test/fixtures/dashboard';
import { DEFAULT_CLAIMS, TEST_SECRET } from '../../../test/session-fixture';
import { parseEconomyFormData } from '$lib/components/admin/adminServer';
import { load as loadAdminOverview } from './+page.server';
import { actions as playersActions, load as loadPlayers } from './players/+page.server';
import { actions as worldActions, load as loadWorld } from './world/+page.server';
import { actions as economyActions, load as loadEconomy } from './economy/+page.server';

const SESSION = { ...DEFAULT_CLAIMS, exp: 4_102_444_800 };

function stubMeAndBackend({
  isAdmin = true,
  meStatus = 200,
  backendStatus = 200,
  backendBody = {} as Record<string, unknown>,
} = {}) {
  vi.stubEnv('PUBLIC_API_BASE', 'https://api.test.invalid/api');
  vi.stubEnv('SESSION_SECRET', TEST_SECRET);
  const fetchSpy = vi.fn<typeof fetch>(async (input) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    if (url.endsWith('/dashboard/me')) {
      return new Response(
        JSON.stringify({
          ...ME_PAYLOAD,
          capabilities: { ...ME_PAYLOAD.capabilities, admin: isAdmin },
        }),
        { status: meStatus, headers: { 'content-type': 'application/json' } },
      );
    }
    return new Response(JSON.stringify(backendBody), {
      status: backendStatus,
      headers: { 'content-type': 'application/json' },
    });
  });
  vi.stubGlobal('fetch', fetchSpy);
  return fetchSpy;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

async function expectHttp404(fn: () => unknown): Promise<void> {
  try {
    await fn();
    expect.unreachable('Expected SvelteKit 404 HttpError');
  } catch (err) {
    expect((err as { status?: number }).status).toBe(404);
  }
}

describe('Admin routes strict 404 gating & actions', () => {
  it('throws 404 on every /admin* load and action for non-admin or unauthenticated callers', async () => {
    for (const opts of [{ isAdmin: false }, { isAdmin: false, meStatus: 401 }]) {
      stubMeAndBackend(opts);
      const locals = {
        session: opts.meStatus === 401 ? null : SESSION,
        me: createMeLoader({ session: opts.meStatus === 401 ? null : SESSION }),
      };

      await expectHttp404(() =>
        loadAdminOverview({ locals, url: new URL('http://localhost/admin') } as Parameters<
          typeof loadAdminOverview
        >[0]),
      );
      await expectHttp404(() =>
        loadPlayers({ locals, url: new URL('http://localhost/admin/players') } as Parameters<
          typeof loadPlayers
        >[0]),
      );
      await expectHttp404(() => loadWorld({ locals } as Parameters<typeof loadWorld>[0]));
      await expectHttp404(() => loadEconomy({ locals } as Parameters<typeof loadEconomy>[0]));

      const postReq = new Request('http://localhost/admin/players', {
        method: 'POST',
        body: new FormData(),
      });
      await expectHttp404(() =>
        playersActions.mute({ locals, request: postReq } as Parameters<
          typeof playersActions.mute
        >[0]),
      );
      await expectHttp404(() =>
        playersActions.wanted({ locals, request: postReq } as Parameters<
          typeof playersActions.wanted
        >[0]),
      );
      await expectHttp404(() =>
        worldActions.spawn({ locals, request: postReq } as Parameters<
          typeof worldActions.spawn
        >[0]),
      );
      await expectHttp404(() =>
        worldActions.remove({ locals, request: postReq } as Parameters<
          typeof worldActions.remove
        >[0]),
      );
      await expectHttp404(() =>
        economyActions.update({ locals, request: postReq } as Parameters<
          typeof economyActions.update
        >[0]),
      );
    }
  });

  it('throws 404 when backend returns admin gate 404 not_found', async () => {
    stubMeAndBackend({
      isAdmin: true,
      backendStatus: 404,
      backendBody: { error: 'not_found' },
    });
    const locals = { session: SESSION, me: createMeLoader({ session: SESSION }) };
    await expectHttp404(() => loadWorld({ locals } as Parameters<typeof loadWorld>[0]));
  });

  it('loads /admin summary and audit log with filters for admin users', async () => {
    const fetchSpy = stubMeAndBackend({
      isAdmin: true,
      backendStatus: 200,
      backendBody: {
        counts: { players_total: 10, online_count: null },
        alerts: [],
        items: [],
      },
    });
    const locals = { session: SESSION, me: createMeLoader({ session: SESSION }) };
    const result = (await loadAdminOverview({
      locals,
      url: new URL('http://localhost/admin?tab=audit&action=admin_mute_player&outcome=ok&limit=25'),
    } as Parameters<typeof loadAdminOverview>[0])) as {
      tab: string;
      filters: unknown;
      summary: { state: string };
      audit: { state: string };
    };

    expect(result.tab).toBe('audit');
    expect(result.filters).toEqual({ action: 'admin_mute_player', outcome: 'ok', limit: 25 });
    expect(result.summary.state).toBe('ok');
    expect(result.audit.state).toBe('ok');
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://api.test.invalid/api/dashboard/admin/audit?limit=25&action=admin_mute_player&outcome=ok',
      expect.any(Object),
    );
  });

  it('validates and submits player mute & world spawn/remove actions', async () => {
    const fetchSpy = stubMeAndBackend({
      isAdmin: true,
      backendStatus: 200,
      backendBody: { status: 'ok' },
    });
    const locals = { session: SESSION, me: createMeLoader({ session: SESSION }) };

    const muteFd = new FormData();
    muteFd.set('target_id', '12345');
    muteFd.set('duration_minutes', '30');
    muteFd.set('reason', 'Spam');
    const muteRes = await playersActions.mute({
      locals,
      request: new Request('http://localhost/admin/players?/mute', {
        method: 'POST',
        body: muteFd,
      }),
    } as Parameters<typeof playersActions.mute>[0]);
    expect(muteRes).toEqual({ action: 'mute', ok: true, message: 'Player #12345 muted.' });

    const spawnFd = new FormData();
    spawnFd.set('kind', 'teleport_point');
    spawnFd.set('name', 'HarborTest');
    spawnFd.set('x', '10');
    spawnFd.set('y', '20');
    spawnFd.set('z', '30');
    const spawnRes = await worldActions.spawn({
      locals,
      request: new Request('http://localhost/admin/world?/spawn', {
        method: 'POST',
        body: spawnFd,
      }),
    } as Parameters<typeof worldActions.spawn>[0]);
    expect(spawnRes).toEqual({ action: 'spawn', ok: true, message: 'Spawned teleport_point.' });

    const postCall = fetchSpy.mock.calls.find(([u]) =>
      String(u).endsWith('/dashboard/admin/world/spawn'),
    );
    expect(JSON.parse(String(postCall?.[1]?.body))).toEqual({
      kind: 'teleport_point',
      params: { x: 10, y: 20, z: 30, yaw: 0, name: 'HarborTest' },
    });
  });

  it('validates bounded economy form data and rejects invalid values', () => {
    const badNeg = new FormData();
    badNeg.set('posting_rate_multiplier', '-1');
    expect(parseEconomyFormData(badNeg)).toEqual({ error: 'invalid_economy_value' });

    const badInvert = new FormData();
    badInvert.set('min_multiplier', '3.0');
    badInvert.set('max_multiplier', '1.0');
    expect(parseEconomyFormData(badInvert)).toEqual({ error: 'invalid_economy_value' });

    const valid = new FormData();
    valid.set('posting_rate_multiplier', '1.5');
    valid.set('has_police_required', '1');
    expect(parseEconomyFormData(valid)).toEqual({
      updates: { posting_rate_multiplier: 1.5, police_required: false },
    });
  });
});
