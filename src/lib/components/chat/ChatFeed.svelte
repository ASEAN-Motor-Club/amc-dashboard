<script lang="ts">
  import {
    feedDayKey,
    formatChatTime,
    formatFeedDay,
    languageShortCode,
    rowKey,
    shouldGroupWithPrevious,
    translationTag,
  } from '$lib/chat/composer';
  import { formatDate } from '$lib/format';
  import type { ChatRow } from '$lib/types';

  let {
    messages,
    targetLanguage = 'en',
    showOriginals = false,
  }: {
    messages: ChatRow[];
    targetLanguage?: string;
    showOriginals?: boolean;
  } = $props();

  // Per-row "Original" reveal state, keyed by the same identity the feed uses.
  let expanded = $state<Record<string, boolean>>({});

  function hasTranslation(message: ChatRow): boolean {
    return Boolean(message.translated_text) && message.translated_text !== message.text;
  }

  function toggle(message: ChatRow) {
    const key = rowKey(message);
    expanded = { ...expanded, [key]: !expanded[key] };
  }

  const entries = $derived.by(() => {
    const now = new Date();
    return messages.map((message, index) => {
      const prev = index > 0 ? messages[index - 1]! : null;
      const prevDay = prev ? feedDayKey(prev.timestamp) : '';
      const currDay = feedDayKey(message.timestamp);
      const dayChanged = Boolean(currDay) && currDay !== prevDay;
      const dayDivider = dayChanged ? formatFeedDay(message.timestamp, now) : null;
      const grouped = shouldGroupWithPrevious(prev, message);
      return {
        message,
        key: rowKey(message),
        grouped,
        dayDivider: dayDivider && dayDivider.label ? dayDivider : null,
      };
    });
  });
</script>

<ol class="py-1" data-testid="chat-log" role="log" aria-live="polite" aria-relevant="additions">
  {#each entries as entry, index (entry.key)}
    {@const message = entry.message}
    {@const translated = hasTranslation(message)}
    {@const key = entry.key}

    {#if entry.dayDivider}
      <li
        class="list-none px-3 py-2"
        role="separator"
        aria-label={entry.dayDivider.label}
        data-testid="chat-date-divider"
      >
        <div class="flex items-center gap-3">
          <span class="border-rule h-px flex-1 border-t"></span>
          <span class="text-fg-muted font-mono text-[11px]">{entry.dayDivider.label}</span>
          <span class="border-rule h-px flex-1 border-t"></span>
        </div>
      </li>
    {/if}

    <li
      class="group border-l-2 px-3 transition-colors {message.own
        ? 'border-accent bg-accent-soft'
        : 'hover:bg-hover border-transparent'} {!entry.grouped && index > 0 && !entry.dayDivider
        ? 'border-t-rule mt-1.5 border-t pt-2.5 pb-1'
        : !entry.grouped
          ? 'pt-2 pb-1'
          : 'py-0.5'}"
      data-testid="chat-message"
      data-own={message.own ? 'true' : undefined}
      data-grouped={entry.grouped ? 'true' : undefined}
    >
      {#if !entry.grouped}
        <div class="mb-0.5 flex flex-wrap items-baseline justify-between gap-2">
          <span class="flex flex-wrap items-baseline gap-2">
            <span class="text-fg text-sm font-semibold">{message.character_name}</span>
            {#if message.source === 'discord'}
              <span
                class="border-rule-strong bg-sunk text-fg-secondary rounded-[2px] border px-1.5 py-0 text-[11px] font-medium"
                data-testid="chat-source-discord"
              >
                Discord
              </span>
            {/if}
            {#if message.own}
              <span
                class="border-accent/40 bg-panel text-fg rounded-[2px] border px-1.5 py-0 text-[11px] font-medium"
                data-testid="chat-own"
              >
                you
              </span>
            {/if}
            {#if message.pending}
              <span class="text-fg-muted font-mono text-xs" role="status">Sending…</span>
            {/if}
          </span>
          <time
            class="text-fg-muted shrink-0 font-mono text-[11px]"
            datetime={message.timestamp}
            title={formatDate(message.timestamp, true)}
          >
            {formatChatTime(message.timestamp)}
          </time>
        </div>
      {/if}

      <div class="flex items-baseline justify-between gap-3">
        <div class="min-w-0 flex-1">
          {#if message.own}
            <!-- Your own line: what you typed stays primary, with the wire form below it. -->
            <p class="text-fg text-sm leading-snug break-words">{message.text}</p>
            {#if translated}
              {@const sentLang =
                message.sent_target ?? (targetLanguage !== 'off' ? targetLanguage : 'en')}
              <p class="text-fg-muted mt-0.5 text-xs break-words" data-testid="chat-sent-as">
                <span class="font-mono">Sent ({languageShortCode(sentLang)}):</span>
                <span lang={sentLang}>{message.translated_text}</span>
              </p>
            {/if}
          {:else if translated}
            <div class="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <p class="text-fg text-sm leading-snug break-words">
                <span class="sr-only">Translation: </span>
                <span lang={targetLanguage}>{message.translated_text}</span>
              </p>
              <span
                class="border-rule bg-panel text-fg-muted shrink-0 rounded-[2px] border px-1 font-mono text-[11px]"
                data-testid="chat-translation-tag"
              >
                {translationTag(message.detected_language, targetLanguage)}
              </span>
              {#if !showOriginals}
                <button
                  type="button"
                  class="text-fg-muted hover:text-fg shrink-0 text-xs underline-offset-2 hover:underline"
                  aria-expanded={Boolean(expanded[key])}
                  data-testid="chat-original-toggle"
                  onclick={() => toggle(message)}
                >
                  {expanded[key] ? 'Hide original' : 'Original'}
                </button>
              {/if}
            </div>
            {#if showOriginals || expanded[key]}
              <p
                class="border-rule-strong text-fg-muted mt-1 border-l-2 pl-2.5 text-xs break-words"
                data-testid="chat-original-text"
              >
                <span class="sr-only">Original: </span>
                <span lang={message.detected_language ?? undefined}>{message.text}</span>
              </p>
            {/if}
          {:else}
            <p class="text-fg text-sm leading-snug break-words">{message.text}</p>
          {/if}
        </div>

        {#if entry.grouped}
          <time
            class="text-fg-muted/60 group-hover:text-fg-muted shrink-0 font-mono text-[11px] transition-opacity"
            datetime={message.timestamp}
            title={formatDate(message.timestamp, true)}
          >
            {formatChatTime(message.timestamp)}
          </time>
        {/if}
      </div>
    </li>
  {/each}
</ol>
