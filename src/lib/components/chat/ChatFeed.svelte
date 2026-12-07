<script lang="ts">
  import { rowKey } from '$lib/chat/composer';
  import { formatDate } from '$lib/format';
  import type { ChatRow } from '$lib/types';

  let { messages, targetLanguage = 'en' }: { messages: ChatRow[]; targetLanguage?: string } =
    $props();

  // Per-row "show original" state, keyed by the same identity the feed uses.
  let expanded = $state<Record<string, boolean>>({});

  function hasTranslation(message: ChatRow): boolean {
    return Boolean(message.translated_text) && message.translated_text !== message.text;
  }

  function toggle(message: ChatRow) {
    const key = rowKey(message);
    expanded = { ...expanded, [key]: !expanded[key] };
  }
</script>

<ol
  class="space-y-3"
  data-testid="chat-log"
  role="log"
  aria-live="polite"
  aria-relevant="additions"
>
  {#each messages as message (rowKey(message))}
    {@const translated = hasTranslation(message)}
    {@const key = rowKey(message)}
    <li class="card" data-testid="chat-message" data-own={message.own ? 'true' : undefined}>
      <div class="flex flex-wrap items-baseline justify-between gap-2">
        <span class="flex items-baseline gap-2">
          <span class="text-fg font-medium">{message.character_name}</span>
          {#if message.own}
            <span class="badge text-xs" data-testid="chat-own">you</span>
          {/if}
          {#if message.pending}
            <span class="text-fg-muted text-xs" role="status">Sending…</span>
          {/if}
        </span>
        <time class="text-fg-muted font-mono text-xs" datetime={message.timestamp}>
          {formatDate(message.timestamp, true)}
        </time>
      </div>

      {#if message.own}
        <!-- Your own line: the original-language text you typed stays the
             primary line, with the English that actually went out below it. -->
        <p class="text-fg-secondary mt-1 break-words">{message.text}</p>
        {#if translated}
          <p class="text-fg-muted mt-1 text-sm break-words" data-testid="chat-sent-as">
            <span class="sr-only">Sent as: </span>
            <span lang="en">{message.translated_text}</span>
          </p>
        {/if}
      {:else if translated && !expanded[key]}
        <p class="text-fg-secondary mt-1 break-words">
          <span class="sr-only">Translation: </span>
          <span lang={targetLanguage}>{message.translated_text}</span>
        </p>
      {:else}
        <p class="text-fg-secondary mt-1 break-words">
          {#if translated}
            <span class="sr-only">Original: </span>
          {/if}
          <span lang={translated ? (message.detected_language ?? undefined) : undefined}>
            {message.text}
          </span>
        </p>
      {/if}

      {#if translated && !message.own}
        <button
          type="button"
          class="text-fg-muted hover:text-fg mt-1 text-xs underline-offset-2 hover:underline"
          aria-expanded={expanded[key] ?? false}
          data-testid="chat-original-toggle"
          onclick={() => toggle(message)}
        >
          {expanded[key] ? 'Hide original' : 'Show original'}
        </button>
      {/if}
    </li>
  {/each}
</ol>
