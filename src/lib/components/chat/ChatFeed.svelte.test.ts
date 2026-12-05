import { page } from '@vitest/browser/context';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import ChatFeed from './ChatFeed.svelte';
import type { ChatRow } from '$lib/types';

const messages: ChatRow[] = [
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
  it('CHAT-FEED-01 shows the translation first and reveals the original on demand', async () => {
    await render(ChatFeed, { messages, targetLanguage: 'en' });
    const rows = page.getByTestId('chat-message').elements();
    expect(rows).toHaveLength(2);

    // Translated line is the primary line, labelled for screen readers.
    expect(rows[0].textContent).toContain('Translation:');
    expect(rows[0].textContent).toContain('Hi everyone');
    const translation = rows[0].querySelector('[lang="en"]');
    expect(translation?.textContent).toContain('Hi everyone');
    // The source text stays behind the toggle.
    expect(rows[0].textContent).not.toContain('Halo semua');

    await page.getByTestId('chat-original-toggle').click();
    expect(page.getByTestId('chat-message').elements()[0].textContent).toContain('Halo semua');
    expect(page.getByTestId('chat-original-toggle').elements()[0].textContent).toContain(
      'Hide original',
    );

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

  it('CHAT-FEED-03 marks an own message you and shows the English that was sent', async () => {
    const own: ChatRow[] = [
      {
        id: 9,
        timestamp: '2026-11-30T10:03:00Z',
        character_name: 'ChatDriver',
        text: 'Halo semua',
        translated_text: 'Hi everyone',
        detected_language: 'id',
        own: true,
      },
    ];
    await render(ChatFeed, { messages: own, targetLanguage: 'en' });

    const row = page.getByTestId('chat-message').elements()[0];
    expect(row.textContent).toContain('you');
    expect(page.getByTestId('chat-own').elements()).toHaveLength(1);
    // Your original-language text is primary; the wire form is shown as sent.
    expect(row.textContent).toContain('Halo semua');
    expect(page.getByTestId('chat-sent-as').elements()[0].textContent).toContain('Hi everyone');
    expect(page.getByTestId('chat-original-toggle').elements()).toHaveLength(0);
  });

  it('CHAT-FEED-04 a pending echo says it is still sending', async () => {
    const pending: ChatRow[] = [
      {
        id: null,
        timestamp: '2026-11-30T10:04:00Z',
        character_name: 'ChatDriver',
        text: 'Halo semua',
        translated_text: null,
        detected_language: null,
        client_id: 'client-1',
        own: true,
        pending: true,
      },
    ];
    await render(ChatFeed, { messages: pending });
    const row = page.getByTestId('chat-message').elements()[0];
    expect(row.textContent).toContain('Sending…');
    expect(row.getAttribute('data-own')).toBe('true');
  });
});
