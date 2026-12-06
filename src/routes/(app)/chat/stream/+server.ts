import { getEnv } from '../../../../env';
import type { RequestHandler } from './$types';

/**
 * Same-origin SSE proxy. The browser's EventSource cannot attach the backend
 * Bearer token, so the server (which owns the signed session cookie) forwards
 * the stream and streams it straight through without buffering.
 */
export const GET: RequestHandler = async ({ locals, fetch, request }) => {
  const jwt = locals.session?.jwt;
  if (!jwt) return new Response('Unauthorized', { status: 401 });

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
    upstream = await fetch(`${getEnv().PUBLIC_API_BASE}/dashboard/chat/stream`, {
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
