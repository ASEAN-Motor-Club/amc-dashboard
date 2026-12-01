<script lang="ts">
  import { onMount } from 'svelte';
  import ChatFeed from '$lib/components/chat/ChatFeed.svelte';
  import FetchError from '$lib/components/FetchError.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import type { ChatMessage } from '$lib/types';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  const LANGUAGES: Record<string, string> = {
    en: 'English',
    id: 'Indonesian',
    'zh-hans': 'Simplified Chinese',
  };

  let live = $state<ChatMessage[]>([]);
  let status = $state<'connecting' | 'live' | 'offline'>('connecting');
  let logEl = $state<HTMLDivElement | null>(null);

  const history = $derived(data.chat.state === 'ok' ? data.chat.data.messages : []);
  const targetLanguage = $derived(data.chat.state === 'ok' ? data.chat.data.target_language : 'en');
  const languageLabel = $derived(LANGUAGES[targetLanguage] ?? targetLanguage);

  // A live event can repeat the newest history row (the page load and the
  // stream race); id/timestamp identity keeps the feed free of duplicates.
  const messages = $derived.by(() => {
    const seen: string[] = [];
    return [...history, ...live].filter((message) => {
      const key =
        message.id?.toString() ?? `${message.timestamp}|${message.character_name}|${message.text}`;
      if (seen.includes(key)) return false;
      seen.push(key);
      return true;
    });
  });

  function keyOf(message: ChatMessage): string {
    return (
      message.id?.toString() ?? `${message.timestamp}|${message.character_name}|${message.text}`
    );
  }

  onMount(() => {
    const source = new EventSource('/chat/stream');
    source.onopen = () => {
      status = 'live';
    };
    source.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data) as ChatMessage;
        if (!message.text) return;
        const key = keyOf(message);
        if (live.some((item) => keyOf(item) === key)) return;
        live = [...live.slice(-199), message];
      } catch {
        // Ignore malformed frames; the stream keeps running.
      }
    };
    source.onerror = () => {
      // Stop retrying a stream the server rejected; history still renders.
      status = 'offline';
      source.close();
    };
    return () => source.close();
  });

  // Follow new messages while the reader is at the bottom of the log.
  $effect(() => {
    if (messages.length && logEl) logEl.scrollTop = logEl.scrollHeight;
  });
</script>

<svelte:head><title>Chat · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-3xl space-y-4">
  <PageHeader title="Chat" description="Public in-game chat, translated live into your language." />

  {#if data.chat.state !== 'ok'}
    <FetchError
      state={data.chat.state === 'error' ? 'error' : data.chat.state}
      resource="live chat"
      status={data.chat.state === 'error' ? data.chat.status : undefined}
    />
  {:else}
    <p class="flex items-center gap-2 text-sm text-slate-400" data-testid="chat-status">
      <span
        class="inline-block h-2 w-2 rounded-full {status === 'live'
          ? 'bg-emerald-400'
          : status === 'connecting'
            ? 'bg-amber-400'
            : 'bg-slate-600'}"
        aria-hidden="true"
      ></span>
      {#if status === 'live'}
        Live · translating to {languageLabel}
      {:else if status === 'connecting'}
        Connecting to live chat…
      {:else}
        Live updates unavailable — showing recent messages
      {/if}
    </p>

    {#if messages.length === 0}
      <EmptyState
        testid="chat-empty"
        message="No chat yet. New messages appear here as players talk in game."
      />
    {:else}
      <div class="max-h-[65vh] overflow-y-auto pr-1" bind:this={logEl}>
        <ChatFeed {messages} {targetLanguage} />
      </div>
    {/if}
  {/if}
</section>
