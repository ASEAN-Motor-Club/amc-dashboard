import { afterEach, describe, expect, it, vi } from 'vitest';
import { LiveStreamStore, type EventSourceLike } from './liveStream.svelte';
import { GET as streamProxyGet } from '../../routes/(app)/stream/+server';

class MockEventSource implements EventSourceLike {
  onopen: ((ev: Event) => unknown) | null = null;
  onmessage: ((ev: MessageEvent) => unknown) | null = null;
  onerror: ((ev: Event) => unknown) | null = null;
  listeners = new Map<string, ((ev: MessageEvent) => void)[]>();
  closed = false;

  constructor(public url: string) {}

  addEventListener(type: string, listener: (ev: MessageEvent) => void): void {
    const existing = this.listeners.get(type) ?? [];
    existing.push(listener);
    this.listeners.set(type, existing);
  }

  emitOpen(): void {
    this.onopen?.(new Event('open'));
  }

  emitNamed(type: string, data: unknown, lastEventId = ''): void {
    const ev = new MessageEvent(type, {
      data: JSON.stringify(data),
      lastEventId,
    });
    for (const fn of this.listeners.get(type) ?? []) {
      fn(ev);
    }
  }

  emitError(): void {
    this.onerror?.(new Event('error'));
  }

  close(): void {
    this.closed = true;
  }
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('LiveStreamStore', () => {
  it('connects, processes snapshot/update/keepalive, and tracks unread notifications', () => {
    const sources: MockEventSource[] = [];
    const store = new LiveStreamStore((url) => {
      const src = new MockEventSource(url);
      sources.push(src);
      return src;
    });

    store.connect('CHAR-GUID-1');
    expect(sources).toHaveLength(1);
    expect(sources[0]?.url).toBe('/stream?character_guid=CHAR-GUID-1');
    expect(store.status).toBe('connecting');

    sources[0]?.emitOpen();
    expect(store.status).toBe('connected');

    sources[0]?.emitNamed(
      'snapshot',
      {
        active_rescue_count: 2,
        active_event_count: 1,
        character_name: 'Alpha',
        character_guid: 'CHAR-GUID-1',
        timestamp: '2026-12-06T22:00:00Z',
      },
      '1',
    );
    expect(store.activeRescueCount).toBe(2);
    expect(store.activeEventCount).toBe(1);
    expect(store.characterName).toBe('Alpha');

    sources[0]?.emitNamed(
      'update',
      {
        active_rescue_count: 3,
        active_event_count: 1,
        character_name: 'Alpha',
        character_guid: 'CHAR-GUID-1',
        timestamp: '2026-12-06T22:00:05Z',
        event: { type: 'rescue_created', message: 'Driver needs help' },
      },
      '2',
    );
    expect(store.activeRescueCount).toBe(3);
    expect(store.unreadCount).toBe(1);
    expect(store.notifications).toHaveLength(1);

    store.markNotificationsRead();
    expect(store.unreadCount).toBe(0);

    sources[0]?.emitNamed('keepalive', {
      active_rescue_count: 3,
      active_event_count: 1,
      timestamp: '2026-12-06T22:00:20Z',
    });
    expect(store.lastTimestamp).toBe('2026-12-06T22:00:20Z');

    store.disconnect();
    expect(store.status).toBe('closed');
    expect(sources[0]?.closed).toBe(true);
  });

  it('reconnects with backoff on error and supports manual reconnect', () => {
    vi.useFakeTimers();
    const sources: MockEventSource[] = [];
    const store = new LiveStreamStore((url) => {
      const src = new MockEventSource(url);
      sources.push(src);
      return src;
    });

    store.connect();
    sources[0]?.emitError();
    expect(store.status).toBe('degraded');
    expect(store.reconnectAttempts).toBe(1);
    expect(sources[0]?.closed).toBe(true);

    vi.advanceTimersByTime(1_000);
    expect(sources).toHaveLength(2);
    expect(store.status).toBe('connecting');

    sources[1]?.emitOpen();
    expect(store.status).toBe('connected');
    expect(store.reconnectAttempts).toBe(0);
  });
});

describe('GET /stream SSE proxy', () => {
  it('returns 401 when unauthenticated', async () => {
    const res = await streamProxyGet({
      locals: { session: null },
      fetch: vi.fn(),
      request: new Request('http://localhost/stream'),
      url: new URL('http://localhost/stream'),
    } as unknown as Parameters<typeof streamProxyGet>[0]);
    expect(res.status).toBe(401);
  });

  it('forwards Bearer JWT, character_guid, and Last-Event-ID without leaking JWT', async () => {
    vi.stubEnv('PUBLIC_API_BASE', 'https://api.test.invalid/api');
    const seen: { url: string; headers: Headers }[] = [];
    const mockFetch = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      seen.push({ url, headers: new Headers(init?.headers) });
      return new Response('id: 5\nevent: snapshot\ndata: {}\n\n', {
        status: 200,
        headers: { 'content-type': 'text/event-stream' },
      });
    });

    const res = await streamProxyGet({
      locals: { session: { jwt: 'super-secret-jwt' } },
      fetch: mockFetch,
      request: new Request('http://localhost/stream?character_guid=ABC&once=true', {
        headers: { 'Last-Event-ID': '4' },
      }),
      url: new URL('http://localhost/stream?character_guid=ABC&once=true'),
    } as unknown as Parameters<typeof streamProxyGet>[0]);

    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('text/event-stream');
    expect(res.headers.get('cache-control')).toBe('no-cache, no-transform');
    expect(res.headers.get('x-accel-buffering')).toBe('no');
    expect(seen).toHaveLength(1);
    expect(seen[0]?.url).toBe(
      'https://api.test.invalid/api/dashboard/stream?character_guid=ABC&once=true',
    );
    expect(seen[0]?.headers.get('authorization')).toBe('Bearer super-secret-jwt');
    expect(seen[0]?.headers.get('last-event-id')).toBe('4');
  });

  it('returns 502 when upstream fetch fails', async () => {
    vi.stubEnv('PUBLIC_API_BASE', 'https://api.test.invalid/api');
    const res = await streamProxyGet({
      locals: { session: { jwt: 'tok' } },
      fetch: vi.fn(async () => {
        throw new Error('connect failed');
      }),
      request: new Request('http://localhost/stream'),
      url: new URL('http://localhost/stream'),
    } as unknown as Parameters<typeof streamProxyGet>[0]);

    expect(res.status).toBe(502);
  });
});
