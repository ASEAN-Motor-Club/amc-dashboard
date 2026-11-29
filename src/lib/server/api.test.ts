import { afterEach, describe, expect, it, vi } from 'vitest';
import { dashboardFetch, characterPath, type RequestLocals } from './api';
import { GUID_ALT } from '../../test/fixtures/dashboard';

const SESSION: RequestLocals = {
  session: {
    sub: 'synthetic-user-id',
    name: 'Test Member',
    avatar: null,
    member: true,
    jwt: 'synthetic.jwt.value',
    exp: 4_102_444_800,
  },
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('dashboardFetch', () => {
  it('maps the two 403 states instead of surfacing an error dump', async () => {
    vi.stubEnv('PUBLIC_API_BASE', 'https://api.test.invalid/api');
    const fetchMock = vi.fn().mockResolvedValueOnce(json({ error: 'not_linked' }, 403));
    vi.stubGlobal('fetch', fetchMock);

    await expect(dashboardFetch('/dashboard/me', SESSION)).resolves.toEqual({
      state: 'not_linked',
    });
    expect(fetchMock.mock.calls[0]?.[0]).toBe('https://api.test.invalid/api/dashboard/me');
    expect((fetchMock.mock.calls[0]?.[1] as RequestInit).headers).toBeInstanceOf(Headers);
  });

  it('maps not_member, 401 and successful JSON', async () => {
    vi.stubEnv('PUBLIC_API_BASE', 'https://api.test.invalid/api');
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ error: 'not_member' }, 403))
      .mockResolvedValueOnce(json({}, 401))
      .mockResolvedValueOnce(json({ member: true }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(dashboardFetch('/dashboard/me', SESSION)).resolves.toEqual({
      state: 'not_member',
    });
    await expect(dashboardFetch('/dashboard/me', SESSION)).resolves.toEqual({
      state: 'unauthorized',
    });
    await expect(dashboardFetch('/dashboard/me', SESSION)).resolves.toEqual({
      state: 'ok',
      data: { member: true },
    });

    const init = fetchMock.mock.calls[2]?.[1] as RequestInit;
    expect((init.headers as Headers).get('Authorization')).toBe('Bearer synthetic.jwt.value');
  });

  it('never calls the backend without a session', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expect(dashboardFetch('/dashboard/me', { session: null })).resolves.toEqual({
      state: 'unauthorized',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('characterPath', () => {
  it('leaves the path unchanged with no selection and appends the GUID', () => {
    expect(characterPath('/dashboard/bank', null)).toBe('/dashboard/bank');
    expect(characterPath('/dashboard/bank', GUID_ALT)).toBe(
      `/dashboard/bank?character_guid=${GUID_ALT}`,
    );
  });

  it('preserves an existing query string without any character_id alias', () => {
    expect(characterPath('/dashboard/deliveries?days=7', GUID_ALT)).toBe(
      `/dashboard/deliveries?days=7&character_guid=${GUID_ALT}`,
    );
    expect(characterPath('/dashboard/deliveries?days=7&limit=50', GUID_ALT)).toBe(
      `/dashboard/deliveries?days=7&limit=50&character_guid=${GUID_ALT}`,
    );
  });
});
