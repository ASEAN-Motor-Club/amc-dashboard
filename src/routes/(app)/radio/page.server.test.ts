/**
 * Unit tests for /radio server load, actions, and /radio/status poll proxy.
 */

import type { Cookies } from '@sveltejs/kit';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMeLoader } from '$lib/server/me';
import { GUID_DRIVER, ME_PAYLOAD } from '../../../test/fixtures/dashboard';
import { DEFAULT_CLAIMS, TEST_SECRET, signedCharacter } from '../../../test/session-fixture';
import { actions, load } from './+page.server';
import { GET as getMyRequests } from './my-requests/+server';
import { GET as getStatus } from './status/+server';

type RequestActionEvent = Parameters<typeof actions.request>[0];
type VoteActionEvent = Parameters<typeof actions.vote>[0];
type SkipActionEvent = Parameters<typeof actions.skip>[0];
type TrendingActionEvent = Parameters<typeof actions.queueTrending>[0];
type LoadEvent = Parameters<typeof load>[0];
type StatusGetEvent = Parameters<typeof getStatus>[0];
type MyRequestsGetEvent = Parameters<typeof getMyRequests>[0];

const SESSION = { ...DEFAULT_CLAIMS, exp: 4_102_444_800 };

function makeCookies(): Cookies {
  const cookie = signedCharacter(GUID_DRIVER);
  return {
    get: (name: string) => (name === cookie.name ? cookie.value : undefined),
  } as unknown as Cookies;
}

function stubBackend(status: number, body: Record<string, unknown>) {
  vi.stubEnv('PUBLIC_API_BASE', 'https://api.test.invalid/api');
  vi.stubEnv('SESSION_SECRET', TEST_SECRET);
  const fetchSpy = vi.fn<typeof fetch>(async (input) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    if (url.endsWith('/dashboard/me')) {
      return new Response(JSON.stringify(ME_PAYLOAD), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    return new Response(JSON.stringify(body), {
      status,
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

describe('/radio server load, actions, and status endpoint', () => {
  it('loads radio state from /dashboard/radio and surfaces admin capability', async () => {
    const radioPayload = {
      online: true,
      now_playing: {
        playing: true,
        song_title: 'Deja Vu',
        folder: 'requests',
        requester: 'Alpha',
        like_count: 5,
      },
      listeners: 8,
      queued_songs: [
        {
          position: 1,
          song_title: 'Gas Gas Gas',
          song_url: 'https://youtu.be/gas',
          requester_name: 'Bravo',
        },
      ],
      recent_requests: [],
      top_liked: [],
    };
    const fetchSpy = stubBackend(200, radioPayload);

    const result = (await load({
      url: new URL('http://localhost/radio'),
      locals: { session: SESSION, me: createMeLoader({ session: SESSION }) },
      parent: async () => ({
        selectedCharacter: { guid: GUID_DRIVER, name: 'Driver' },
        capabilities: {
          admin: true,
          police_on_duty: false,
          gov_employee: false,
          event_staff: false,
        },
      }),
    } as unknown as LoadEvent)) as {
      isAdmin: boolean;
      radio: unknown;
      myRequests: unknown;
      playlists: unknown;
    };

    expect(result.isAdmin).toBe(true);
    expect(result.radio).toEqual({ state: 'ok', data: radioPayload });
    expect(result.myRequests).toEqual({ state: 'ok', data: radioPayload });
    expect(result.playlists).toEqual({ state: 'ok', data: radioPayload });
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://api.test.invalid/api/dashboard/radio',
      expect.objectContaining({ headers: expect.any(Headers) }),
    );
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://api.test.invalid/api/dashboard/radio/my-requests',
      expect.objectContaining({ headers: expect.any(Headers) }),
    );
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://api.test.invalid/api/dashboard/radio/playlists',
      expect.objectContaining({ headers: expect.any(Headers) }),
    );
  });

  it('rejects empty song request locally without hitting backend', async () => {
    const fetchSpy = stubBackend(200, {});
    const formData = new FormData();
    formData.set('query', '   ');
    const request = new Request('http://localhost/radio?/request', {
      method: 'POST',
      body: formData,
    });

    const result = (await actions.request({
      cookies: makeCookies(),
      locals: { session: SESSION, me: createMeLoader({ session: SESSION }) },
      request,
    } as RequestActionEvent)) as { status: number; data: Record<string, unknown> };

    expect(result.status).toBe(400);
    expect(result.data.error).toBe('invalid_query');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('submits song request with selected character_guid and returns queued title', async () => {
    const fetchSpy = stubBackend(200, { status: 'queued', title: 'Nightcall' });
    const formData = new FormData();
    formData.set('query', 'Nightcall');
    const request = new Request('http://localhost/radio?/request', {
      method: 'POST',
      body: formData,
    });

    const result = await actions.request({
      cookies: makeCookies(),
      locals: { session: SESSION, me: createMeLoader({ session: SESSION }) },
      request,
    } as RequestActionEvent);

    expect(result).toEqual({
      action: 'request',
      ok: true,
      status: 'queued',
      title: 'Nightcall',
    });
    const postCall = fetchSpy.mock.calls.find(([u]) =>
      String(u).endsWith('/dashboard/radio/request'),
    );
    expect(postCall).toBeDefined();
    expect(JSON.parse(String(postCall?.[1]?.body))).toEqual({
      character_guid: GUID_DRIVER,
      query: 'Nightcall',
    });
  });

  it('surfaces 429 rate_limited on request failure and preserves query', async () => {
    stubBackend(429, { error: 'rate_limited' });
    const formData = new FormData();
    formData.set('query', 'Gas Gas Gas');
    const request = new Request('http://localhost/radio?/request', {
      method: 'POST',
      body: formData,
    });

    const result = (await actions.request({
      cookies: makeCookies(),
      locals: { session: SESSION, me: createMeLoader({ session: SESSION }) },
      request,
    } as RequestActionEvent)) as { status: number; data: Record<string, unknown> };

    expect(result.status).toBe(429);
    expect(result.data.error).toBe('rate_limited');
    expect(result.data.query).toBe('Gas Gas Gas');
  });

  it('forwards vote, skip, and queueTrending actions', async () => {
    stubBackend(200, { status: 'ok', song_title: 'Deja Vu', like_count: 6 });
    const voteForm = new FormData();
    voteForm.set('vote', 'like');
    const voteRes = await actions.vote({
      cookies: makeCookies(),
      locals: { session: SESSION, me: createMeLoader({ session: SESSION }) },
      request: new Request('http://localhost/radio?/vote', { method: 'POST', body: voteForm }),
    } as VoteActionEvent);
    expect(voteRes).toEqual({
      action: 'vote',
      ok: true,
      vote: 'like',
      song_title: 'Deja Vu',
      like_count: 6,
    });

    stubBackend(200, { status: 'skipped' });
    const skipRes = await actions.skip({
      locals: { session: SESSION },
    } as SkipActionEvent);
    expect(skipRes).toEqual({ action: 'skip', ok: true });

    stubBackend(200, { status: 'queued', title: 'Trending Hit' });
    const trendRes = await actions.queueTrending({
      locals: { session: SESSION },
    } as TrendingActionEvent);
    expect(trendRes).toEqual({ action: 'queueTrending', ok: true, title: 'Trending Hit' });
  });

  it('proxies /radio/status for background polling', async () => {
    const payload = {
      online: true,
      now_playing: null,
      listeners: 3,
      recent_requests: [],
      top_liked: [],
    };
    stubBackend(200, payload);
    const resp = await getStatus({
      locals: { session: SESSION, me: createMeLoader({ session: SESSION }) },
    } as unknown as StatusGetEvent);
    expect(resp.status).toBe(200);
    expect(await resp.json()).toEqual(payload);
  });

  it('proxies /radio/my-requests for per-user request history', async () => {
    const myRequestsPayload = {
      online: true,
      requests: [
        {
          id: 1,
          song_title: 'Deja Vu',
          song_url: 'https://youtu.be/dejavu',
          requester_name: 'Driver',
          requested_at: '2026-12-07T08:00:00Z',
          can_rerequest: false,
          blocked_reason: 'recently_queued',
        },
      ],
    };
    stubBackend(200, myRequestsPayload);
    const resp = await getMyRequests({
      locals: { session: SESSION, me: createMeLoader({ session: SESSION }) },
    } as unknown as MyRequestsGetEvent);
    expect(resp.status).toBe(200);
    expect(await resp.json()).toEqual(myRequestsPayload);
  });

  it('uses extended 55s timeout for request and queueTrending actions', async () => {
    const timeoutSpy = vi.spyOn(AbortSignal, 'timeout');
    stubBackend(200, { status: 'queued', title: 'Night of Fire' });

    const reqForm = new FormData();
    reqForm.set('query', 'https://youtu.be/fire');
    const reqRes = await actions.request({
      cookies: makeCookies(),
      locals: { session: SESSION, me: createMeLoader({ session: SESSION }) },
      request: new Request('http://localhost/radio?/request', { method: 'POST', body: reqForm }),
    } as RequestActionEvent);
    expect(reqRes).toEqual({
      action: 'request',
      ok: true,
      status: 'queued',
      title: 'Night of Fire',
    });

    const trendRes = await actions.queueTrending({
      locals: { session: SESSION },
    } as TrendingActionEvent);
    expect(trendRes).toEqual({ action: 'queueTrending', ok: true, title: 'Night of Fire' });

    expect(timeoutSpy).toHaveBeenCalledWith(55_000);
  });
});
