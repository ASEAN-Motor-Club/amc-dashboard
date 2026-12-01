<script lang="ts">
  import { formatDate } from '$lib/format';
  import type { ChatMessage } from '$lib/types';

  let { messages, targetLanguage = 'en' }: { messages: ChatMessage[]; targetLanguage?: string } =
    $props();

  /** Stable identity for history rows (id) and live rows (timestamp+author). */
  function key(message: ChatMessage): string {
    return (
      message.id?.toString() ?? `${message.timestamp}|${message.character_name}|${message.text}`
    );
  }
</script>

<ol
  class="space-y-3"
  data-testid="chat-log"
  role="log"
  aria-live="polite"
  aria-relevant="additions"
>
  {#each messages as message (key(message))}
    <li class="card" data-testid="chat-message">
      <div class="flex flex-wrap items-baseline justify-between gap-2">
        <span class="font-medium text-slate-100">{message.character_name}</span>
        <time class="text-xs text-slate-400" datetime={message.timestamp}>
          {formatDate(message.timestamp, true)}
        </time>
      </div>
      <p class="mt-1 break-words text-slate-200">{message.text}</p>
      {#if message.translated_text}
        <p class="mt-1 text-sm break-words text-slate-300">
          <span class="sr-only">Translation: </span>
          <span lang={targetLanguage}>{message.translated_text}</span>
        </p>
      {/if}
    </li>
  {/each}
</ol>
