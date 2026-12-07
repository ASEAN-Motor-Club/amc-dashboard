import { fail, type Cookies } from '@sveltejs/kit';
import { presenceEndpoints } from '$lib/api/endpoints/presence';
import type { PresenceResponse } from '$lib/api/types/presence';
import {
  CHAT_TARGET_COOKIE,
  LANGUAGE_LABELS,
  isPlayerLanguage,
  normalizeLanguage,
  parseChatTarget,
  type ChatTargetCode,
} from '$lib/chat/composer';
import {
  characterPath,
  dashboardFetch,
  dashboardRequest,
  type DashboardRequestResult,
} from '$lib/server/api';
import { selectedCharacterGuid } from '$lib/server/character';
import { CHARACTER_TTL, cookieOptions } from '$lib/server/session';
import type {
  ChatHistoryResponse,
  ChatPreviewResponse,
  ChatSendResponse,
  SettingsResponse,
} from '$lib/types';
import { getEnv, isSecureOrigin } from '../../../env';
import type { Actions, PageServerLoad } from './$types';

const CLIENT_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function setChatTargetCookie(cookies: Cookies | undefined, target: ChatTargetCode): void {
  if (!cookies) return;
  const env = getEnv();
  cookies.set(CHAT_TARGET_COOKIE, target, {
    ...cookieOptions(isSecureOrigin(env.DASHBOARD_PUBLIC_URL), CHARACTER_TTL),
    httpOnly: false,
  });
}

export const load: PageServerLoad = async ({ cookies, locals, parent, url }) => {
  // `selectedCharacter` comes from the layout's signed cookie resolution; the
  // page only displays it, the write actions re-resolve through the same rule.
  const { selectedCharacter, presence: layoutPresence } = await parent();
  const queryTarget = parseChatTarget(url.searchParams.get('target'));
  const cookieTarget = parseChatTarget(cookies.get(CHAT_TARGET_COOKIE));
  const explicitTarget = queryTarget ?? cookieTarget;

  const chatUrl = explicitTarget
    ? `/dashboard/chat?limit=50&cached_only=true&target=${encodeURIComponent(explicitTarget)}`
    : '/dashboard/chat?limit=50&cached_only=true';

  const [chat, settings, me, presenceResult] = await Promise.all([
    dashboardFetch<ChatHistoryResponse>(chatUrl, locals),
    dashboardFetch<SettingsResponse>('/dashboard/settings', locals),
    locals.me(),
    dashboardFetch<PresenceResponse>(
      presenceEndpoints.presence(selectedCharacter?.guid ?? null),
      locals,
    ).catch(() => null),
  ]);

  const targetLanguage: ChatTargetCode =
    explicitTarget ??
    (settings.state === 'ok'
      ? normalizeLanguage(settings.data.language)
      : chat.state === 'ok'
        ? normalizeLanguage(chat.data.target_language)
        : 'en');

  const presence =
    presenceResult && presenceResult.state === 'ok'
      ? presenceResult.data
      : (layoutPresence ?? null);

  const history = chat.state === 'ok' ? chat.data : null;

  return {
    chat,
    history,
    settings,
    me,
    selectedCharacter,
    targetLanguage,
    presence,
    isCharacterOnline: presence?.online ?? null,
  };
};

async function readForm(request: Request): Promise<FormData> {
  try {
    return await request.formData();
  } catch {
    return new FormData();
  }
}

function formString(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === 'string' ? value : '';
}

/** Turn a raw backend failure into a SvelteKit action failure, keeping the code. */
function backendFailure(result: DashboardRequestResult<unknown>) {
  if (result.state === 'unauthorized') return fail(401, { code: 'unauthorized' });
  if (result.state !== 'error') return fail(502, { code: 'chat_unavailable' });
  const status = result.status >= 400 && result.status <= 599 ? result.status : 502;
  return fail(status, {
    code: result.code ?? 'chat_unavailable',
    ...(typeof result.retry_after_s === 'number' ? { retry_after_s: result.retry_after_s } : {}),
  });
}

export const actions = {
  preview: async ({ locals, request }) => {
    if (!locals.session) return fail(401, { code: 'unauthorized' });
    const form = await readForm(request);
    const text = formString(form, 'text');
    const rawLang = formString(form, 'language').trim();
    const language = rawLang ? parseChatTarget(rawLang) : 'en';
    if (rawLang && !language) {
      return fail(422, { code: 'invalid_language' });
    }

    const result = await dashboardRequest<ChatPreviewResponse>('/dashboard/chat/preview', locals, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text, language: language ?? 'en' }),
    });
    if (result.state !== 'ok') return backendFailure(result);
    return result.data;
  },

  send: async ({ cookies, locals, request }) => {
    if (!locals.session) return fail(401, { code: 'unauthorized' });
    const form = await readForm(request);
    const text = formString(form, 'text');
    const clientId = formString(form, 'client_id').trim();
    if (!CLIENT_ID_PATTERN.test(clientId)) {
      return fail(400, { code: 'invalid_client_id' });
    }
    const rawTarget = formString(form, 'target_language').trim();
    const targetLanguage = rawTarget ? parseChatTarget(rawTarget) : 'en';
    if (rawTarget && !targetLanguage) {
      return fail(422, { code: 'invalid_language' });
    }

    // The send route accepts ?character_guid=; the selected character MUST
    // travel with the request so delivery uses the character the page shows.
    const guid = await selectedCharacterGuid(locals, cookies);
    const result = await dashboardRequest<ChatSendResponse>(
      characterPath('/dashboard/chat', guid),
      locals,
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          // Same value as client_id: a retried submission replays the stored
          // response instead of delivering the line twice.
          'Idempotency-Key': clientId,
        },
        body: JSON.stringify({
          text,
          client_id: clientId,
          idempotency_key: clientId,
          target_language: targetLanguage ?? 'en',
        }),
      },
    );
    if (result.state !== 'ok') return backendFailure(result);
    return result.data;
  },

  language: async ({ cookies, locals, request }) => {
    if (!locals.session) return fail(401, { code: 'unauthorized' });
    const form = await readForm(request);
    const language = parseChatTarget(formString(form, 'language'));
    if (!language) {
      return fail(422, { code: 'invalid_language' });
    }

    if (isPlayerLanguage(language)) {
      const result = await dashboardRequest<SettingsResponse>(
        '/dashboard/settings/language',
        locals,
        {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ language }),
        },
      );
      if (result.state !== 'ok') return backendFailure(result);

      setChatTargetCookie(cookies, language);
      return result.data;
    }

    // Extended targets (off, ms, th, vi, tl, ja, ko) persist via cookie/localStorage
    // without sending an unsupported code to Player.language.
    setChatTargetCookie(cookies, language);
    return {
      language,
      label: LANGUAGE_LABELS[language],
    } satisfies SettingsResponse;
  },
} satisfies Actions;
