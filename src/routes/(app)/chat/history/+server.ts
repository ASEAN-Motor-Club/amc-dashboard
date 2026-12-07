import { json } from '@sveltejs/kit';
import { CHAT_TARGET_COOKIE, parseChatTarget } from '$lib/chat/composer';
import { dashboardFetch } from '$lib/server/api';
import type { ChatHistoryResponse } from '$lib/types';
import type { RequestHandler } from './$types';

const CHAT_TRANSLATE_TIMEOUT_MS = 25_000;

export const GET: RequestHandler = async ({ cookies, locals, request, url }) => {
  const target = parseChatTarget(url.searchParams.get('target') ?? cookies.get(CHAT_TARGET_COOKIE));
  const path = target
    ? `/dashboard/chat?limit=50&target=${encodeURIComponent(target)}`
    : '/dashboard/chat?limit=50';

  const result = await dashboardFetch<ChatHistoryResponse>(path, locals, {
    timeoutMs: CHAT_TRANSLATE_TIMEOUT_MS,
    signal: request.signal,
  });
  if (result.state === 'unauthorized') {
    return json({ error: 'unauthorized' }, { status: 401 });
  }
  if (result.state === 'not_linked' || result.state === 'not_member') {
    return json({ error: result.state }, { status: 403 });
  }
  if (result.state !== 'ok') {
    return json(
      { error: result.code ?? 'chat_unavailable' },
      { status: result.status >= 400 && result.status <= 599 ? result.status : 502 },
    );
  }
  return json(result.data, {
    headers: { 'Cache-Control': 'no-store' },
  });
};
