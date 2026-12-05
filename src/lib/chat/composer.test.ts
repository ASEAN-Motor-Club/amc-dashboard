import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ChatRow, ChatSendResponse } from '$lib/types';
import {
  MAX_CHAT_LENGTH,
  buildFeed,
  chatSendErrorMessage,
  composerBlock,
  composerPlaceholder,
  createLanguageController,
  createPreviewController,
  createSubmissionTracker,
  normalizeLanguage,
  optimisticRow,
  previewLine,
  reconcileSend,
  type LanguageSnapshot,
  type PreviewOutcome,
  type PreviewSnapshot,
} from './composer';

const RESULT = { text: 'hello', translated_text: 'hello', target: 'en', translated: false };

function sendResponse(overrides: Partial<ChatSendResponse> = {}): ChatSendResponse {
  return {
    message: {
      id: 42,
      timestamp: '2026-12-05T10:00:00Z',
      character_name: 'ChatDriver',
      text: 'Halo semua',
      translated_text: 'Hi everyone',
      detected_language: 'id',
    },
    delivered_as: 'player',
    translated: true,
    latency_ms: 14,
    roster_stale: false,
    ...overrides,
  };
}

afterEach(() => {
  vi.useRealTimers();
});

describe('language mapping', () => {
  it('CHAT-L-01 normalises stored locales and aliases to the selector value', () => {
    expect(normalizeLanguage('en-gb')).toBe('en');
    expect(normalizeLanguage('id')).toBe('id');
    expect(normalizeLanguage('zh-hans')).toBe('zh-hans');
    expect(normalizeLanguage('cn')).toBe('zh-hans');
    expect(normalizeLanguage(null)).toBe('en');
    expect(normalizeLanguage('klingon')).toBe('en');
  });

  it('CHAT-L-02 the placeholder names the active language', () => {
    expect(composerPlaceholder('id')).toBe('Message in Bahasa Indonesia…');
    expect(composerPlaceholder('zh-hans')).toBe('Message in 简体中文…');
  });
});

describe('preview controller', () => {
  it('CHAT-P-01 debounces once per idle and aborts the in-flight request', async () => {
    vi.useFakeTimers();
    const calls: { text: string; signal: AbortSignal }[] = [];
    const resolvers: ((outcome: PreviewOutcome) => void)[] = [];
    const run = vi.fn((text: string, signal: AbortSignal) => {
      calls.push({ text, signal });
      return new Promise<PreviewOutcome>((resolve) => resolvers.push(resolve));
    });
    const states: PreviewSnapshot[] = [];
    const controller = createPreviewController({
      run,
      onChange: (snapshot) => states.push(snapshot),
    });

    controller.schedule('h');
    controller.schedule('he');
    controller.schedule('hel');
    await vi.advanceTimersByTimeAsync(399);
    expect(run).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    expect(run).toHaveBeenCalledTimes(1);
    expect(calls[0].text).toBe('hel');

    // A new keystroke while the first request is in flight aborts it and
    // restarts the debounce window.
    controller.schedule('hell');
    expect(calls[0].signal.aborted).toBe(true);
    await vi.advanceTimersByTimeAsync(400);
    expect(run).toHaveBeenCalledTimes(2);
    expect(calls[1].text).toBe('hell');

    // The aborted response must never overwrite the newer draft.
    resolvers[0]({ kind: 'ok', result: RESULT });
    await Promise.resolve();
    expect(states.at(-1)?.status).toBe('pending');

    resolvers[1]({ kind: 'ok', result: { ...RESULT, text: 'hell' } });
    await Promise.resolve();
    await Promise.resolve();
    expect(states.at(-1)?.status).toBe('ready');
    expect(previewLine(states.at(-1)!)).toBe('Sends as: hello');
  });

  it('CHAT-P-02 empty or command drafts never request a preview', async () => {
    vi.useFakeTimers();
    const run = vi.fn(async () => ({ kind: 'ok' as const, result: RESULT }));
    const states: PreviewSnapshot[] = [];
    const controller = createPreviewController({
      run,
      onChange: (snapshot) => states.push(snapshot),
    });

    controller.schedule('   ');
    controller.schedule('/teleport');
    await vi.advanceTimersByTimeAsync(1000);
    expect(run).not.toHaveBeenCalled();
    expect(states.every((state) => state.status === 'idle')).toBe(true);
  });
});

describe('composer disabled matrix', () => {
  const base = {
    signedIn: true,
    member: true,
    muted: false,
    retryAfterS: 0,
    text: 'hello',
    sending: false,
  };

  it('CHAT-C-01 reports one reason per blocked state, in precedence order', () => {
    expect(composerBlock(base)).toBeNull();
    expect(composerBlock({ ...base, signedIn: false, text: '' })).toBe('signed_out');
    expect(composerBlock({ ...base, member: false })).toBe('not_member');
    expect(composerBlock({ ...base, muted: true })).toBe('muted');
    expect(composerBlock({ ...base, retryAfterS: 5 })).toBe('rate_limited');
    expect(composerBlock({ ...base, sending: true, text: '' })).toBe('sending');
    expect(composerBlock({ ...base, text: '   ' })).toBe('empty');
    expect(composerBlock({ ...base, text: 'x'.repeat(MAX_CHAT_LENGTH + 1) })).toBe('too_long');
    expect(composerBlock({ ...base, text: '  /ban' })).toBe('command');
  });
});

describe('submission identity', () => {
  it('CHAT-S-01 reuses the client_id for a retry and rotates it for a new message', () => {
    let next = 0;
    const tracker = createSubmissionTracker(() => `id-${(next += 1)}`);

    expect(tracker.idFor('hello')).toBe('id-1');
    // Same submission retried (e.g. after a rate-limit or network failure).
    expect(tracker.idFor('hello')).toBe('id-1');
    // Edited text is a new submission.
    expect(tracker.idFor('hello!')).toBe('id-2');
    tracker.reset();
    expect(tracker.idFor('hello')).toBe('id-3');
  });
});

describe('optimistic echo reconciliation', () => {
  const optimistic = optimisticRow({
    text: 'Halo semua',
    clientId: 'client-1',
    characterName: 'ChatDriver',
    timestamp: '2026-12-05T09:59:59Z',
    translatedText: 'Hi everyone',
  });

  it('CHAT-O-01 replaces the sending row with the backend message, no duplicate', () => {
    const rows = reconcileSend([optimistic], sendResponse(), 'client-1');
    expect(rows).toHaveLength(1);
    expect(rows[0].id).toBe(42);
    expect(rows[0].pending).toBe(false);
    expect(rows[0].own).toBe(true);
    expect(rows[0].delivered_as).toBe('player');
  });

  it('CHAT-O-02 drops an SSE echo that arrived before the POST response', () => {
    const echo: ChatRow = {
      id: null,
      timestamp: '2026-12-05T10:00:00Z',
      character_name: 'ChatDriver',
      text: 'Hi everyone',
      translated_text: null,
      detected_language: null,
    };
    const rows = reconcileSend([optimistic, echo], sendResponse(), 'client-1');
    expect(rows).toHaveLength(1);
    expect(rows[0].id).toBe(42);
  });

  it('CHAT-O-03 buildFeed marks the SSE echo own and never duplicates live/history', () => {
    const history: ChatRow[] = [
      {
        id: 1,
        timestamp: '2026-12-05T09:00:00Z',
        character_name: 'Other',
        text: 'hi',
        translated_text: null,
        detected_language: null,
      },
    ];
    const liveEcho: ChatRow = {
      id: null,
      timestamp: '2026-12-05T09:59:59Z',
      character_name: 'ChatDriver',
      text: 'Hi everyone',
      translated_text: null,
      detected_language: null,
    };
    const feed = buildFeed(history, [liveEcho], [optimistic]);
    expect(feed).toHaveLength(2);
    expect(feed[1].own).toBe(true);

    const withConfirmed = buildFeed(
      history,
      [],
      [reconcileSend([optimistic], sendResponse(), 'client-1')[0]],
    );
    expect(withConfirmed).toHaveLength(2);
    expect(withConfirmed[1].own).toBe(true);
  });

  it('CHAT-O-04 a streamed echo that arrives before the response is folded in, not doubled', () => {
    const confirmed = reconcileSend([optimistic], sendResponse(), 'client-1')[0];
    const liveEcho: ChatRow = {
      id: null,
      timestamp: '2026-12-05T10:00:00Z',
      character_name: 'ChatDriver',
      text: 'Hi everyone',
      translated_text: null,
      detected_language: null,
    };

    // SSE delivered the message first; the POST response lands afterwards.
    const feed = buildFeed([], [liveEcho], [confirmed]);
    expect(feed).toHaveLength(1);
    expect(feed[0].id).toBe(42);
    expect(feed[0].own).toBe(true);
  });
});

describe('language controller', () => {
  it('CHAT-L-03 a failed PATCH reverts the selection and surfaces an error', async () => {
    const snapshots: LanguageSnapshot[] = [];
    const reload = vi.fn(async () => {});
    const controller = createLanguageController({
      initial: 'en-gb',
      save: async () => false,
      reload,
      onChange: (snapshot) => snapshots.push(snapshot),
    });

    await controller.select('id');
    expect(controller.state.selected).toBe('en');
    expect(controller.state.saved).toBe('en');
    expect(controller.state.saving).toBe(false);
    expect(controller.state.error).toMatch(/Could not save your language/);
    expect(reload).not.toHaveBeenCalled();
    // The saving state was published before the failure.
    expect(snapshots.some((snapshot) => snapshot.saving && snapshot.selected === 'id')).toBe(true);
  });

  it('CHAT-L-04 a successful PATCH keeps the choice and reloads the feed', async () => {
    const reload = vi.fn(async () => {});
    const controller = createLanguageController({
      initial: 'en',
      save: async () => true,
      reload,
    });

    await controller.select('zh-hans');
    expect(controller.state.selected).toBe('zh-hans');
    expect(controller.state.saved).toBe('zh-hans');
    expect(controller.state.error).toBeNull();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('CHAT-L-05 a thrown save is treated as a failed save', async () => {
    const controller = createLanguageController({
      initial: 'en',
      save: async () => {
        throw new Error('network');
      },
      reload: async () => {},
    });
    await controller.select('id');
    expect(controller.state.selected).toBe('en');
    expect(controller.state.error).not.toBeNull();
  });
});

describe('error copy', () => {
  it('CHAT-E-01 maps backend codes to actionable English without echoing codes', () => {
    expect(chatSendErrorMessage('muted')).toMatch(/muted/i);
    expect(chatSendErrorMessage('rate_limited', 30)).toMatch(/30s/);
    expect(chatSendErrorMessage('chat_unavailable')).toMatch(/unavailable/i);
    expect(chatSendErrorMessage('wat')).not.toContain('wat');
  });
});
