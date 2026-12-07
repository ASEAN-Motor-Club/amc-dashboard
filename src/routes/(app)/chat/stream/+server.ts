import { CHAT_TARGET_COOKIE, parseChatTarget } from '$lib/chat/composer';
import { getEnv } from '../../../../env';
import type { RequestHandler } from './$types';

/**
 * Same-origin SSE proxy. The browser's EventSource cannot attach the backend
 * Bearer token, so the server (which owns the signed session cookie) forwards
 * the stream and forwards the active `?target=` translation language.
 */
export const GET: RequestHandler = async ({ cookies, locals, fetch, request, url }) => {
  const jwt = locals.session?.jwt;
  if (!jwt) return new Response('Unauthorized', { status: 401 });

  const target = parseChatTarget(url.searchParams.get('target') ?? cookies.get(CHAT_TARGET_COOKIE));
  const upstreamUrl = target
    ? `${getEnv().PUBLIC_API_BASE}/dashboard/chat/stream?target=${encodeURIComponent(target)}`
    : `${getEnv().PUBLIC_API_BASE}/dashboard/chat/stream`;

  const headers: Record<string, string> = {
    Authorization: `Bearer ${jwt}`,
    Accept: 'text/event-stream',
  };
  const lastEventId = request.headers.get('last-event-id');
  if (lastEventId) {
    headers['Last-Event-ID'] = lastEventId;
  }

  let upstream: Response;
  try {
    upstream = await fetch(upstreamUrl, {
      headers,
      signal: request.signal,
    });
  } catch {
    return new Response('Chat stream unavailable', { status: 502 });
  }

  if (upstream.status === 401) {
    return new Response('Unauthorized', { status: 401 });
  }
  if (!upstream.ok || !upstream.body) {
    return new Response('Chat stream unavailable', { status: 502 });
  }

  return new Response(upstream.body, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
};
