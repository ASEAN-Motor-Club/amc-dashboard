/**
 * Browser transport for the `/chat` page.
 *
 * Mutations go through SvelteKit form actions on the existing route: the action
 * attaches the server-side JWT and forwards to the backend. Form actions only
 * accept form-encoded bodies; the `x-sveltekit-action` header asks for the
 * JSON envelope, which is decoded with SvelteKit's own `deserialize`.
 */

import { deserialize } from '$app/forms';
import type { LanguageCode, PreviewOutcome } from './composer';
import type { ChatPreviewResponse, ChatSendResponse, SettingsResponse } from '$lib/types';

export type ChatAction = 'preview' | 'send' | 'language';

export type ActionOutcome<T> =
  { ok: true; data: T } | { ok: false; status: number; code?: string; retryAfterS?: number };

type FailureData = Record<string, unknown> & {
  code?: string;
  retry_after_s?: number;
};

function readNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

export async function postChatAction<T>(
  action: ChatAction,
  payload: Record<string, string>,
  signal?: AbortSignal,
): Promise<ActionOutcome<T>> {
  let response: Response;
  try {
    response = await fetch(`?/${action}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/x-www-form-urlencoded',
        'x-sveltekit-action': 'true',
      },
      body: new URLSearchParams(payload).toString(),
      signal,
    });
  } catch (error) {
    if ((error as { name?: string })?.name === 'AbortError') throw error;
    return { ok: false, status: 0, code: 'network_error' };
  }

  let result;
  try {
    result = deserialize<Record<string, unknown>, FailureData>(await response.text());
  } catch {
    return { ok: false, status: response.status, code: 'unexpected_response' };
  }

  if (result.type === 'success') {
    return { ok: true, data: (result.data ?? {}) as T };
  }

  if (result.type === 'failure') {
    const data = result.data ?? {};
    return {
      ok: false,
      status: result.status,
      ...(typeof data.code === 'string' ? { code: data.code } : {}),
      ...(readNumber(data.retry_after_s) !== undefined
        ? { retryAfterS: readNumber(data.retry_after_s) }
        : {}),
    };
  }

  if (result.type === 'redirect') {
    return { ok: false, status: 0, code: 'redirect' };
  }

  return { ok: false, status: 500, code: 'unexpected_response' };
}

export async function fetchPreview(
  text: string,
  language: LanguageCode,
  signal: AbortSignal,
): Promise<PreviewOutcome> {
  try {
    const outcome = await postChatAction<ChatPreviewResponse>(
      'preview',
      { text, language },
      signal,
    );
    if (outcome.ok) return { kind: 'ok', result: outcome.data };
    return { kind: 'error', code: outcome.code, retryAfterS: outcome.retryAfterS };
  } catch {
    return { kind: 'aborted' };
  }
}

export async function requestPreview(
  text: string,
  signal: AbortSignal,
  language: LanguageCode = 'en',
): Promise<PreviewOutcome> {
  return fetchPreview(text, language, signal);
}

export async function sendMessage(
  text: string,
  clientId: string,
  targetLanguage: LanguageCode = 'en',
): Promise<ActionOutcome<ChatSendResponse>> {
  return postChatAction<ChatSendResponse>('send', {
    text,
    client_id: clientId,
    target_language: targetLanguage,
  });
}

export async function postChatSend(
  text: string,
  clientId: string,
  targetLanguage: LanguageCode = 'en',
): Promise<ActionOutcome<ChatSendResponse>> {
  return sendMessage(text, clientId, targetLanguage);
}

export async function patchLanguage(
  language: LanguageCode,
): Promise<ActionOutcome<SettingsResponse>> {
  return postChatAction<SettingsResponse>('language', { language });
}
