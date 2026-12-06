import { eventsEndpoints } from '$lib/api/endpoints/events';
import { getEnv } from '../../../env';
import type { RequestHandler } from './$types';

/**
 * Same-origin SSE proxy for the general dashboard live stream (EP-104).
 * Forwards the server-held JWT as a Bearer header without exposing it to the browser.
 */
export const GET: RequestHandler = async ({ locals, fetch, request, url }) => {
  const jwt = locals.session?.jwt;
  if (!jwt) return new Response('Unauthorized', { status: 401 });

  const characterGuid = url.searchParams.get('character_guid');
  let upstreamPath = eventsEndpoints.stream(characterGuid);
  if (url.searchParams.get('once') === 'true') {
    const separator = upstreamPath.includes('?') ? '&' : '?';
    upstreamPath = `${upstreamPath}${separator}once=true`;
  }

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
    upstream = await fetch(`${getEnv().PUBLIC_API_BASE}${upstreamPath}`, {
      headers,
      signal: request.signal,
    });
  } catch {
    return new Response('Live stream unavailable', { status: 502 });
  }

  if (upstream.status === 401) {
    return new Response('Unauthorized', { status: 401 });
  }
  if (!upstream.ok || !upstream.body) {
    return new Response('Live stream unavailable', { status: 502 });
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
