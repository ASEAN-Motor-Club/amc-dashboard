/**
 * Chat client rules shared by the `/chat` page and its tests.
 *
 * Everything here is framework-free: the page wires runes to these helpers,
 * and the unit suite exercises the rules (debounce/abort, disabled matrix,
 * submission identity, optimistic reconciliation, language revert, grouping)
 * without a DOM. UI chrome stays English; only chat content is translated.
 */

import { formatDate } from '$lib/format';
import type { ChatMessage, ChatRow, ChatSendResponse } from '$lib/types';

/** Backend MAX_TEXT_LENGTH (dashboard_chat_routes.py). */
export const MAX_CHAT_LENGTH = 200;
/** Idle delay before the composer asks for a translation preview. */
export const PREVIEW_DEBOUNCE_MS = 400;
/** Two minutes: consecutive messages by the same author within this window group together. */
export const AUTHOR_GROUP_WINDOW_MS = 120_000;

export const CHAT_TARGET_COOKIE = 'amc_chat_target';
export const CHAT_TARGET_STORAGE_KEY = 'amc_chat_target';
export const CHAT_OUTGOING_STORAGE_KEY = 'amc_chat_outgoing_target';

// --- language ---------------------------------------------------------------

export type ChatTargetCode =
  'off' | 'en' | 'id' | 'zh-hans' | 'ms' | 'th' | 'vi' | 'tl' | 'ja' | 'ko' | 'ru';

/** Alias kept for existing callers/tests; covers all 10 chat target codes. */
export type LanguageCode = ChatTargetCode;

export type PlayerLanguageCode = 'en' | 'id' | 'zh-hans';

export const PLAYER_LANGUAGE_CODES: readonly PlayerLanguageCode[] = [
  'en',
  'id',
  'zh-hans',
] as const;

export interface LanguageOption {
  value: ChatTargetCode;
  label: string;
  short: string;
}

/** All 11 read-feed target languages supported by `/dashboard/chat`. */
export const CHAT_LANGUAGES: readonly LanguageOption[] = [
  { value: 'off', label: 'Original (no translation)', short: 'ORIG' },
  { value: 'en', label: 'English', short: 'EN' },
  { value: 'id', label: 'Bahasa Indonesia', short: 'ID' },
  { value: 'zh-hans', label: '简体中文', short: 'ZH' },
  { value: 'ms', label: 'Bahasa Melayu', short: 'MS' },
  { value: 'th', label: 'ภาษาไทย', short: 'TH' },
  { value: 'vi', label: 'Tiếng Việt', short: 'VI' },
  { value: 'tl', label: 'Tagalog', short: 'TL' },
  { value: 'ja', label: '日本語', short: 'JA' },
  { value: 'ko', label: '한국어', short: 'KO' },
  { value: 'ru', label: 'Русский', short: 'RU' },
] as const;

/** Outgoing composer translation options (relabels `off` for clarity). */
export const OUTGOING_LANGUAGES: readonly LanguageOption[] = CHAT_LANGUAGES.map((option) =>
  option.value === 'off' ? { ...option, label: 'As typed (no translation)' } : option,
);

/** Alias kept for backward compatibility. */
export const LANGUAGE_OPTIONS: readonly LanguageOption[] = CHAT_LANGUAGES;

export const LANGUAGE_LABELS: Record<ChatTargetCode, string> = {
  off: 'Original (no translation)',
  en: 'English',
  id: 'Bahasa Indonesia',
  'zh-hans': '简体中文',
  ms: 'Bahasa Melayu',
  th: 'ภาษาไทย',
  vi: 'Tiếng Việt',
  tl: 'Tagalog',
  ja: '日本語',
  ko: '한국어',
  ru: 'Русский',
};

export const OUTGOING_LANGUAGE_LABELS: Record<ChatTargetCode, string> = {
  ...LANGUAGE_LABELS,
  off: 'As typed (no translation)',
};

const SHORT_CODES: Record<ChatTargetCode, string> = {
  off: 'ORIG',
  en: 'EN',
  id: 'ID',
  'zh-hans': 'ZH',
  ms: 'MS',
  th: 'TH',
  vi: 'VI',
  tl: 'TL',
  ja: 'JA',
  ko: 'KO',
  ru: 'RU',
};

const PLAYER_LANGUAGE_SET = new Set<string>(PLAYER_LANGUAGE_CODES);

/** True if the code is one of the 3 backend-persisted `Player.language` values. */
export function isPlayerLanguage(code: string | null | undefined): code is PlayerLanguageCode {
  return typeof code === 'string' && PLAYER_LANGUAGE_SET.has(code);
}

/**
 * Parse any stored locale/alias into one of the 10 valid `ChatTargetCode` values,
 * returning `null` if the input does not match a known language.
 */
export function parseChatTarget(raw: string | null | undefined): ChatTargetCode | null {
  const value = (raw ?? '').trim().toLowerCase().replaceAll('_', '-');
  if (!value) return null;

  if (value === 'off' || value === 'original' || value === 'none') return 'off';
  if (value === 'en' || value === 'eng' || value.startsWith('en-') || value === 'english') {
    return 'en';
  }
  if (
    value === 'id' ||
    value === 'ind' ||
    value.startsWith('id-') ||
    value === 'indonesia' ||
    value === 'indonesian'
  ) {
    return 'id';
  }
  if (
    value === 'zh' ||
    value === 'cn' ||
    value === 'zh-hans' ||
    value === 'zh-cn' ||
    value === 'zh-sg' ||
    value.startsWith('zh-hans-') ||
    value === 'chinese'
  ) {
    return 'zh-hans';
  }
  if (value === 'ms' || value === 'msa' || value === 'may' || value === 'malay') return 'ms';
  if (value === 'th' || value === 'tha' || value === 'thai') return 'th';
  if (value === 'vi' || value === 'vie' || value === 'vietnamese') return 'vi';
  if (value === 'tl' || value === 'tgl' || value === 'fil' || value === 'tagalog') return 'tl';
  if (value === 'ja' || value === 'jp' || value === 'jpn' || value === 'japanese') return 'ja';
  if (value === 'ko' || value === 'kr' || value === 'kor' || value === 'korean') return 'ko';
  if (
    value === 'ru' ||
    value === 'rus' ||
    value.startsWith('ru-') ||
    value === 'russian'
  ) {
    return 'ru';
  }
  return null;
}

/**
 * Normalise any stored locale/alias the backend may return into the selector
 * value. The backend stores `en-gb` while the selector uses `en`.
 */
export function normalizeLanguage(stored: string | null | undefined): ChatTargetCode {
  return parseChatTarget(stored) ?? 'en';
}

/** Compact monospace code for badges (`ID`, `EN`, `ZH`, `MS`, `TH`, `VI`, `TL`, `JA`, `KO`). */
export function languageShortCode(code: string | null | undefined): string {
  const parsed = parseChatTarget(code);
  if (parsed) return SHORT_CODES[parsed];
  const cleaned = (code ?? '').trim();
  if (!cleaned) return '??';
  return cleaned.split(/[-_]/)[0]!.slice(0, 4).toUpperCase();
}

/** Compact translation badge label, e.g. `ID → EN` or `[EN]`. */
export function translationTag(
  detectedLanguage: string | null | undefined,
  targetLanguage: string | null | undefined,
): string {
  const targetShort = languageShortCode(targetLanguage);
  if (!detectedLanguage) return `[${targetShort}]`;
  const sourceShort = languageShortCode(detectedLanguage);
  if (sourceShort === targetShort) return `[${targetShort}]`;
  return `${sourceShort} → ${targetShort}`;
}

/** Placeholder names the active outgoing language, e.g. `Message in Bahasa Indonesia…`. */
export function composerPlaceholder(language: ChatTargetCode): string {
  if (language === 'off') return 'Message as typed…';
  return `Message in ${LANGUAGE_LABELS[language]}…`;
}

// --- draft validation -------------------------------------------------------

/** A leading slash is an in-game command; the dashboard is not a console. */
export function isCommandDraft(text: string): boolean {
  return text.trimStart().startsWith('/');
}

/** Trimmed draft used for validation; the counter tracks the raw input. */
export function normalizeDraft(text: string): string {
  return text.trim();
}

export type ComposerBlock =
  | 'signed_out'
  | 'not_member'
  | 'no_character'
  | 'muted'
  | 'rate_limited'
  | 'sending'
  | 'empty'
  | 'too_long'
  | 'command'
  | null;

export interface ComposerGate {
  signedIn: boolean;
  member: boolean;
  /** False when no character is selected; defaults to true when omitted. */
  hasCharacter?: boolean;
  muted: boolean;
  /** Seconds still to wait from a 429, 0 when not rate limited. */
  retryAfterS: number;
  text: string;
  sending: boolean;
}

/** The single reason the composer cannot submit, in precedence order. */
export function composerBlock(gate: ComposerGate): ComposerBlock {
  if (!gate.signedIn) return 'signed_out';
  if (!gate.member) return 'not_member';
  if (gate.hasCharacter === false) return 'no_character';
  if (gate.muted) return 'muted';
  if (gate.retryAfterS > 0) return 'rate_limited';
  if (gate.sending) return 'sending';
  if (normalizeDraft(gate.text).length === 0) return 'empty';
  if (gate.text.length > MAX_CHAT_LENGTH) return 'too_long';
  if (isCommandDraft(gate.text)) return 'command';
  return null;
}

/** Human reason shown next to a disabled Send button (English chrome). */
export function composerBlockMessage(block: ComposerBlock, retryAfterS = 0): string | null {
  switch (block) {
    case 'signed_out':
      return 'Sign in to chat.';
    case 'not_member':
      return 'Only club members can chat from the dashboard.';
    case 'no_character':
      return 'Select a character to chat from the dashboard.';
    case 'muted':
      return 'Chat is unavailable while you are muted.';
    case 'rate_limited':
      return `Rate limited — you can send again in ${Math.max(1, retryAfterS)}s.`;
    case 'sending':
      return 'Sending…';
    case 'empty':
      return 'Type a message to send.';
    case 'too_long':
      return `Messages are limited to ${MAX_CHAT_LENGTH} characters.`;
    case 'command':
      return 'Commands are not available here; use the in-game chat.';
    default:
      return null;
  }
}

/** Backend send error code -> quiet, actionable English text. */
export function chatSendErrorMessage(code: string | undefined, retryAfterS = 0): string {
  switch (code) {
    case 'muted':
      return 'You are muted in game, so the message was not sent.';
    case 'rate_limited':
      return `You are sending too quickly. Try again in ${Math.max(1, retryAfterS)}s.`;
    case 'duplicate_message':
      return 'You just sent that exact line. Wait a moment before repeating it.';
    case 'idempotency_conflict':
      return 'That submission id was already used for a different message. Try again.';
    case 'invalid_text':
      return 'That message could not be sent as typed.';
    case 'text_too_long':
      return `Messages are limited to ${MAX_CHAT_LENGTH} characters.`;
    case 'invalid_character':
      return 'No character is available to send as. Pick a character and try again.';
    case 'invalid_language':
      return 'That translation language is not supported.';
    case 'invalid_client_id':
    case 'invalid_idempotency_key':
      return 'The message could not be submitted. Reload the page and try again.';
    case 'chat_unavailable':
      return 'Game chat is temporarily unavailable. Your message was not sent.';
    case 'unauthorized':
      return 'Your session expired. Sign in again to chat.';
    case 'not_member':
      return 'Only club members can chat from the dashboard.';
    default:
      return 'The message could not be sent. Please try again.';
  }
}

// --- preview ----------------------------------------------------------------

export interface PreviewResult {
  text: string;
  translated_text: string;
  target: string;
  translated: boolean;
}

export type PreviewOutcome =
  | { kind: 'ok'; result: PreviewResult }
  | { kind: 'error'; code?: string; retryAfterS?: number }
  | { kind: 'aborted' };

export interface PreviewSnapshot {
  status: 'idle' | 'pending' | 'ready' | 'error';
  /** Source text the snapshot describes. */
  text: string | null;
  result: PreviewResult | null;
  error: string | null;
}

export const IDLE_PREVIEW: PreviewSnapshot = {
  status: 'idle',
  text: null,
  result: null,
  error: null,
};

export interface PreviewController {
  /** Debounce a new draft; cancels timers and in-flight requests. */
  schedule(text: string): void;
  cancel(): void;
  dispose(): void;
}

/**
 * One preview request per idle period. Every `schedule()` aborts the previous
 * request and restarts the timer, so typing never fires per keystroke and a
 * stale response can never overwrite a newer draft.
 */
export function createPreviewController(options: {
  run: (text: string, signal: AbortSignal) => Promise<PreviewOutcome>;
  onChange: (snapshot: PreviewSnapshot) => void;
  delayMs?: number;
}): PreviewController {
  const delayMs = options.delayMs ?? PREVIEW_DEBOUNCE_MS;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let inflight: AbortController | null = null;
  let token = 0;
  let disposed = false;

  function cancel() {
    token += 1;
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    if (inflight !== null) {
      inflight.abort();
      inflight = null;
    }
  }

  function schedule(text: string) {
    if (disposed) return;
    cancel();
    const draft = normalizeDraft(text);
    if (draft.length === 0 || draft.length > MAX_CHAT_LENGTH || isCommandDraft(draft)) {
      options.onChange(IDLE_PREVIEW);
      return;
    }

    options.onChange({ status: 'pending', text: draft, result: null, error: null });
    const mine = token;
    timer = setTimeout(() => {
      timer = null;
      const controller = new AbortController();
      inflight = controller;
      void options
        .run(draft, controller.signal)
        .then((outcome) => {
          if (disposed || mine !== token || controller.signal.aborted) return;
          inflight = null;
          if (outcome.kind === 'ok') {
            options.onChange({
              status: 'ready',
              text: draft,
              result: outcome.result,
              error: null,
            });
          } else if (outcome.kind === 'error') {
            options.onChange({
              status: 'error',
              text: draft,
              result: null,
              error: outcome.code ?? 'Preview unavailable.',
            });
          }
        })
        .catch(() => {
          if (disposed || mine !== token || controller.signal.aborted) return;
          inflight = null;
          options.onChange({
            status: 'error',
            text: draft,
            result: null,
            error: 'Preview unavailable.',
          });
        });
    }, delayMs);
  }

  function dispose() {
    disposed = true;
    cancel();
  }

  return { schedule, cancel, dispose };
}

/**
 * Formatted preview line for the composer footer.
 * When `target` is passed, renders `Sends as (<LANG>): <text>` or `Sends as typed`.
 * Without `target`, renders `Sends as: <text>`.
 */
export function previewLine(snapshot: PreviewSnapshot, target?: ChatTargetCode): string | null {
  if (snapshot.status !== 'ready' || snapshot.result === null) return null;
  const resolvedTarget = target ?? parseChatTarget(snapshot.result.target);
  if (resolvedTarget === 'off' || snapshot.result.target === 'off') {
    return 'Sends as typed';
  }
  const text = snapshot.result.translated_text || snapshot.result.text;
  if (!text) return null;
  if (target !== undefined) {
    return `Sends as (${languageShortCode(target)}): ${text}`;
  }
  return `Sends as: ${text}`;
}

// --- submission identity ----------------------------------------------------

export interface SubmissionTracker {
  /** Stable client_id for the same message; a new id when the text changes. */
  idFor(text: string): string;
  reset(): void;
}

/**
 * A retry of the same submission reuses its client_id (so the backend's
 * idempotency key replays instead of delivering twice); a different message
 * gets a fresh one.
 */
export function createSubmissionTracker(newId: () => string): SubmissionTracker {
  let id: string | null = null;
  let text: string | null = null;
  return {
    idFor(next: string): string {
      if (id === null || text !== next) {
        id = newId();
        text = next;
      }
      return id;
    },
    reset(): void {
      id = null;
      text = null;
    },
  };
}

// --- feed rows & grouping ---------------------------------------------------

export function rowKey(row: ChatRow): string {
  if (typeof row.id === 'number') return `id:${row.id}`;
  if (row.client_id) return `client:${row.client_id}`;
  return `raw:${row.timestamp}|${row.character_name}|${row.text}`;
}

const bangkokDayFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Bangkok',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const bangkokTimeFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Bangkok',
  timeStyle: 'short',
});

/** Canonical `YYYY-MM-DD` day key in Asia/Bangkok. */
export function feedDayKey(timestamp: string): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return '';
  return bangkokDayFormatter.format(date);
}

/** Human day divider label (`Today`, `Yesterday`, or formatted date). */
export function formatFeedDay(
  timestamp: string,
  now: Date = new Date(),
): { dayKey: string; label: string } {
  const dayKey = feedDayKey(timestamp);
  if (!dayKey) return { dayKey: '', label: '' };
  const todayKey = bangkokDayFormatter.format(now);
  if (dayKey === todayKey) return { dayKey, label: 'Today' };
  const yesterday = new Date(now.getTime() - 86_400_000);
  if (dayKey === bangkokDayFormatter.format(yesterday)) {
    return { dayKey, label: 'Yesterday' };
  }
  return { dayKey, label: formatDate(timestamp, false) };
}

/** Compact `HH:MM` timestamp in Asia/Bangkok for message rows. */
export function formatChatTime(timestamp: string): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return timestamp;
  return bangkokTimeFormatter.format(date);
}

/**
 * Consecutive messages from the same author within 2 minutes on the same day
 * collapse the repeated author header.
 */
export function shouldGroupWithPrevious(prev: ChatRow | null, curr: ChatRow): boolean {
  if (!prev) return false;
  if (prev.character_name !== curr.character_name) return false;
  if (Boolean(prev.own) !== Boolean(curr.own)) return false;
  const prevDay = feedDayKey(prev.timestamp);
  const currDay = feedDayKey(curr.timestamp);
  if (!prevDay || prevDay !== currDay) return false;
  const diff = new Date(curr.timestamp).getTime() - new Date(prev.timestamp).getTime();
  return Number.isFinite(diff) && diff >= 0 && diff <= AUTHOR_GROUP_WINDOW_MS;
}

/** Client-side filter matching author, original text, or translated text. */
export function filterChatMessages(messages: ChatRow[], query: string): ChatRow[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return messages;
  return messages.filter(
    (msg) =>
      msg.character_name.toLowerCase().includes(needle) ||
      msg.text.toLowerCase().includes(needle) ||
      (msg.translated_text ?? '').toLowerCase().includes(needle),
  );
}

function contentMatches(a: ChatRow, b: ChatRow): boolean {
  if (a.character_name !== b.character_name) return false;
  const left = [a.text, a.translated_text].filter((value): value is string => Boolean(value));
  const right = [b.text, b.translated_text].filter((value): value is string => Boolean(value));
  return left.some((value) => right.includes(value));
}

export interface OptimisticInput {
  text: string;
  clientId: string;
  characterName: string;
  timestamp: string;
  translatedText?: string | null;
  sentTarget?: string | null;
}

/** Row shown immediately on send, before the backend has accepted it. */
export function optimisticRow(input: OptimisticInput): ChatRow {
  return {
    id: null,
    timestamp: input.timestamp,
    character_name: input.characterName,
    text: input.text,
    translated_text: input.translatedText ?? null,
    detected_language: null,
    client_id: input.clientId,
    own: true,
    pending: true,
    ...(input.sentTarget !== undefined ? { sent_target: input.sentTarget } : {}),
  };
}

/**
 * Replace the optimistic row with the backend's authoritative message.
 *
 * Matches by client_id, and also drops an SSE echo (id-null row with the same
 * author/text) so a message that arrived over the stream before its POST
 * response cannot be rendered twice.
 */
export function reconcileSend(
  rows: ChatRow[],
  response: ChatSendResponse,
  clientId: string,
  timestamp?: string,
  sentTarget?: string | null,
): ChatRow[] {
  const message = response.message;
  const confirmed: ChatRow = {
    ...message,
    timestamp: message.timestamp || timestamp || new Date().toISOString(),
    client_id: clientId,
    own: true,
    pending: false,
    delivered_as: response.delivered_as,
    roster_stale: response.roster_stale,
    ...(sentTarget !== undefined ? { sent_target: sentTarget } : {}),
  };

  const kept = rows.filter((row) => {
    if (row.client_id === clientId) return false;
    if (typeof confirmed.id === 'number' && row.id === confirmed.id) return false;
    if (row.id === null && contentMatches(row, confirmed)) return false;
    return true;
  });

  return [...kept, confirmed];
}

/**
 * Merge server history, SSE rows and local (optimistic/confirmed) rows into
 * one feed with stable identity and no duplicates.
 */
export function buildFeed(
  history: ChatRow[] | ChatMessage[],
  live: ChatRow[],
  local: ChatRow[],
): ChatRow[] {
  const rows: ChatRow[] = [];
  const seen = new Set<string>();

  function add(row: ChatRow) {
    const key = rowKey(row);
    if (seen.has(key)) return;
    seen.add(key);
    rows.push(row);
  }

  for (const row of history) add(row);
  for (const row of live) add(row);

  for (const row of local) {
    if (typeof row.id === 'number') {
      const index = rows.findIndex((candidate) => candidate.id === row.id);
      if (index >= 0) {
        // The same message is already in history/SSE; keep its position but
        // attach the composer's own-message markers.
        rows[index] = { ...rows[index], ...row, own: true, pending: false };
        continue;
      }
      // A live row for this same message can arrive before the POST response
      // (SSE rows carry no id); fold it into the confirmed row, never both.
      const streamed = rows.findIndex(
        (candidate) => candidate.id === null && contentMatches(candidate, row),
      );
      if (streamed >= 0) {
        rows[streamed] = { ...rows[streamed], ...row, own: true, pending: false };
        continue;
      }
      add(row);
      continue;
    }

    const echo = rows.findIndex((candidate) => contentMatches(candidate, row));
    if (echo >= 0) {
      rows[echo] = { ...rows[echo], own: true };
      continue;
    }
    add(row);
  }

  return rows;
}

// --- language persist -------------------------------------------------------

export interface LanguageSnapshot {
  selected: ChatTargetCode;
  saved: ChatTargetCode;
  saving: boolean;
  error: string | null;
}

export interface LanguageController {
  readonly state: LanguageSnapshot;
  select(next: ChatTargetCode): Promise<void>;
  /** Sync from reactive server/prop data when no manual override is pending. */
  sync(external: string | null | undefined): void;
}

/**
 * Optimistic language switch: the selection moves at once, keeps `saving` true
 * through both the preference save AND feed reload (so 5-6s backend translation
 * remains visible), reverts with a visible error if the save fails, and tracks
 * reactive prop updates unless manually overridden.
 */
export function createLanguageController(options: {
  initial: string | null | undefined;
  save: (language: ChatTargetCode) => Promise<boolean>;
  reload: (language: ChatTargetCode) => Promise<void>;
  onChange?: (snapshot: LanguageSnapshot) => void;
}): LanguageController {
  const initial = normalizeLanguage(options.initial);
  let lastExternal = initial;
  let manualOverride = false;
  let state: LanguageSnapshot = {
    selected: initial,
    saved: initial,
    saving: false,
    error: null,
  };

  function publish() {
    options.onChange?.({ ...state });
  }

  return {
    get state() {
      return { ...state };
    },
    sync(external: string | null | undefined) {
      const normalized = normalizeLanguage(external);
      if (state.saving) return;
      if (normalized === lastExternal && manualOverride) return;
      lastExternal = normalized;
      manualOverride = false;
      if (normalized === state.selected && normalized === state.saved) return;
      state = {
        ...state,
        selected: normalized,
        saved: normalized,
        error: null,
      };
      publish();
    },
    async select(next: ChatTargetCode) {
      if (state.saving || next === state.selected) return;
      const previous = state.saved;
      manualOverride = true;
      state = { ...state, selected: next, saving: true, error: null };
      publish();

      let ok: boolean;
      try {
        ok = await options.save(next);
      } catch {
        ok = false;
      }

      if (!ok) {
        manualOverride = false;
        state = {
          selected: previous,
          saved: previous,
          saving: false,
          error: 'Could not save your language. Your previous choice is still active.',
        };
        publish();
        return;
      }

      // Publish the confirmed target so the SSE effect can reconnect while
      // keeping `saving: true` until `reload()` finishes fetching history.
      state = { selected: next, saved: next, saving: true, error: null };
      publish();
      try {
        await options.reload(next);
      } catch {
        // The save is authoritative; a failed reload only leaves the old feed
        // until the next navigation.
      } finally {
        state = { ...state, saving: false };
        publish();
      }
    },
  };
}
