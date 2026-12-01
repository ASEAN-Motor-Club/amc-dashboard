import { page } from '@vitest/browser/context';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import ChatFeed from './ChatFeed.svelte';
import type { ChatMessage } from '$lib/types';

const messages: ChatMessage[] = [
  {
    id: 1,
    timestamp: '2026-11-30T10:01:00Z',
    character_name: 'ChatDriver',
    text: 'Halo semua',
    translated_text: 'Hi everyone',
    detected_language: 'id',
  },
  {
    id: 2,
    timestamp: '2026-11-30T10:02:00Z',
    character_name: 'ChatDriver',
    text: 'See you at the depot',
    translated_text: null,
    detected_language: null,
  },
];

describe('ChatFeed', () => {
  it('CHAT-FEED-01 renders each message and labels its translation', async () => {
    await render(ChatFeed, { messages, targetLanguage: 'en' });
    const rows = page.getByTestId('chat-message').elements();
    expect(rows).toHaveLength(2);

    expect(rows[0].textContent).toContain('Halo semua');
    expect(rows[0].textContent).toContain('Translation:');
    const translation = rows[0].querySelector('[lang="en"]');
    expect(translation?.textContent).toContain('Hi everyone');

    // An already-target-language message gets one block, not an empty duplicate.
    expect(rows[1].textContent).toContain('See you at the depot');
    expect(rows[1].querySelector('[lang]')).toBeNull();
  });

  it('CHAT-FEED-02 the list is a labelled live log', async () => {
    await render(ChatFeed, { messages });
    const log = page.getByTestId('chat-log').elements()[0] as Element;
    expect(log.tagName).toBe('OL');
    expect(log.getAttribute('role')).toBe('log');
    expect(log.getAttribute('aria-live')).toBe('polite');
  });
});
