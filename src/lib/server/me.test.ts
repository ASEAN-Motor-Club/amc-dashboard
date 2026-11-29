import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMeLoader } from './me';
import { ME_PAYLOAD } from '../../test/fixtures/dashboard';

const SESSION = {
  jwt: 'a.jwt.value',
  sub: '1',
  name: 'x',
  avatar: null,
  member: true,
  exp: 9_999_999_999,
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('per-request /me memoisation (CH-C-01)', () => {
  it('CH-C-01 concurrent and sequential readers share one backend call', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify(ME_PAYLOAD), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const loadMe = createMeLoader({ session: SESSION });
    const [first, second, third] = await Promise.all([loadMe(), loadMe(), loadMe()]);
    await loadMe();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(first).toEqual(second);
    expect(third).toEqual(first);
    expect(fetchMock.mock.calls[0]).toEqual(
      expect.arrayContaining([expect.stringContaining('/dashboard/me')]),
    );
  });

  it('CH-C-01 a failed result is cached too, so one request never retries /me', async () => {
    const fetchMock = vi.fn(async () => new Response('{}', { status: 500 }));
    vi.stubGlobal('fetch', fetchMock);

    const loadMe = createMeLoader({ session: SESSION });
    const first = await loadMe();
    const second = await loadMe();

    expect(first).toEqual(second);
    expect(first.state).toBe('error');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('CH-C-01 a new request gets a fresh loader', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify(ME_PAYLOAD), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await createMeLoader({ session: SESSION })();
    await createMeLoader({ session: SESSION })();

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
