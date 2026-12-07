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
  it('CHAT-FEED-01 shows the translation first and reveals the original non-destructively underneath', async () => {
    await render(ChatFeed, { messages, targetLanguage: 'en' });
    const rows = page.getByTestId('chat-message').elements();
    expect(rows).toHaveLength(2);

    // Translated line is the primary line with monospace language tag.
    expect(rows[0].textContent).toContain('Translation:');
    expect(rows[0].textContent).toContain('Hi everyone');
    expect(page.getByTestId('chat-translation-tag').elements()[0].textContent).toContain('ID → EN');
    const translation = rows[0].querySelector('[lang="en"]');
    expect(translation?.textContent).toContain('Hi everyone');
    // The source text stays behind the toggle.
    expect(rows[0].textContent).not.toContain('Halo semua');

    await page.getByTestId('chat-original-toggle').click();
    const expandedRow = page.getByTestId('chat-message').elements()[0];
    // Both translation and original are visible together.
    expect(expandedRow.textContent).toContain('Hi everyone');
    expect(expandedRow.textContent).toContain('Halo semua');
    expect(page.getByTestId('chat-original-toggle').elements()[0].textContent).toContain(
      'Hide original',
    );

    // Second consecutive message within 2 minutes groups under the first author header.
    expect(rows[1].getAttribute('data-grouped')).toBe('true');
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

  it('CHAT-FEED-03 marks an own message you and shows the target language that was sent', async () => {
    const own: ChatRow[] = [
      {
        id: 9,
        timestamp: '2026-11-30T10:03:00Z',
        character_name: 'ChatDriver',
        text: 'Halo semua',
        translated_text: 'Hi everyone',
        detected_language: 'id',
        own: true,
        sent_target: 'en',
      },
    ];
    await render(ChatFeed, { messages: own, targetLanguage: 'en' });

    const row = page.getByTestId('chat-message').elements()[0];
    expect(row.textContent).toContain('you');
    expect(page.getByTestId('chat-own').elements()).toHaveLength(1);
    // Your original-language text is primary; the wire form is shown as Sent (EN).
    expect(row.textContent).toContain('Halo semua');
    const sentAs = page.getByTestId('chat-sent-as').elements()[0].textContent ?? '';
    expect(sentAs).toContain('Sent (EN):');
    expect(sentAs).toContain('Hi everyone');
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

  it('CHAT-FEED-05 renders date dividers across day boundaries and breaks author grouping after 2 min', async () => {
    const multiDay: ChatRow[] = [
      {
        id: 1,
        timestamp: '2026-11-29T10:00:00Z',
        character_name: 'ChatDriver',
        text: 'Day one first',
        translated_text: null,
        detected_language: null,
      },
      {
        id: 2,
        timestamp: '2026-11-29T10:05:00Z',
        character_name: 'ChatDriver',
        text: 'Day one five minutes later',
        translated_text: null,
        detected_language: null,
      },
      {
        id: 3,
        timestamp: '2026-11-30T10:00:00Z',
        character_name: 'ChatDriver',
        text: 'Day two message',
        translated_text: null,
        detected_language: null,
      },
    ];
    await render(ChatFeed, { messages: multiDay, targetLanguage: 'en' });

    expect(page.getByTestId('chat-date-divider').elements()).toHaveLength(2);
    const rows = page.getByTestId('chat-message').elements();
    expect(rows[0].getAttribute('data-grouped')).toBeNull();
    expect(rows[1].getAttribute('data-grouped')).toBeNull();
    expect(rows[2].getAttribute('data-grouped')).toBeNull();
  });

  it('CHAT-FEED-06 global showOriginals renders originals underneath without per-row toggle', async () => {
    await render(ChatFeed, { messages, targetLanguage: 'en', showOriginals: true });
    expect(page.getByTestId('chat-original-toggle').elements()).toHaveLength(0);
    const originals = page.getByTestId('chat-original-text').elements();
    expect(originals).toHaveLength(1);
    expect(originals[0].textContent).toContain('Halo semua');
  });

  it('CHAT-FEED-07 renders Discord source badge for Discord translation-channel messages', async () => {
    const withDiscord: ChatRow[] = [
      {
        id: 21,
        timestamp: '2026-11-30T10:05:00Z',
        character_name: 'DiscordDriver',
        text: 'Saya kirim sekarang',
        translated_text: 'I am delivering now',
        detected_language: 'id',
        source: 'discord',
      },
    ];
    await render(ChatFeed, { messages: withDiscord, targetLanguage: 'en' });
    expect(page.getByTestId('chat-source-discord').elements()).toHaveLength(1);
    expect(page.getByTestId('chat-source-discord').elements()[0].textContent).toContain('Discord');
  });
});
