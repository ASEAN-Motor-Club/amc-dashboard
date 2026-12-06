<script lang="ts">
  import { invalidateAll } from '$app/navigation';
  import { onMount } from 'svelte';
  import ChatFeed from '$lib/components/chat/ChatFeed.svelte';
  import FetchError from '$lib/components/FetchError.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import {
    MAX_CHAT_LENGTH,
    IDLE_PREVIEW,
    LANGUAGE_LABELS,
    LANGUAGE_OPTIONS,
    buildFeed,
    chatSendErrorMessage,
    composerBlock,
    composerBlockMessage,
    composerPlaceholder,
    createLanguageController,
    createPreviewController,
    createSubmissionTracker,
    isCommandDraft,
    normalizeDraft,
    normalizeLanguage,
    optimisticRow,
    previewLine,
    reconcileSend,
    type LanguageCode,
    type LanguageSnapshot,
    type PreviewSnapshot,
  } from '$lib/chat/composer';
  import { patchLanguage, postChatSend, requestPreview } from '$lib/chat/transport';
  import type { ChatRow } from '$lib/types';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  function detectLanguage(): LanguageCode {
    if (data.settings.state === 'ok') return normalizeLanguage(data.settings.data.language);
    if (data.chat.state === 'ok') return normalizeLanguage(data.chat.data.target_language);
    return 'en';
  }
  const startLanguage = detectLanguage();

  let live = $state<ChatRow[]>([]);
  let local = $state<ChatRow[]>([]);
  let status = $state<'connecting' | 'live' | 'offline'>('connecting');
  let reconnectNonce = $state(0);
  let logEl = $state<HTMLDivElement | null>(null);
  let nearBottom = $state(true);

  let draft = $state('');
  let sending = $state(false);
  let muted = $state(false);
  let rateLimitUntil = $state<number | null>(null);
  let clock = $state(Date.now());
  let sendError = $state<string | null>(null);
  let announceNote = $state<string | null>(null);
  let previewState = $state<PreviewSnapshot>(IDLE_PREVIEW);
  let languageState = $state<LanguageSnapshot>({
    selected: startLanguage,
    saved: startLanguage,
    saving: false,
    error: null,
  });

  const history = $derived<ChatRow[]>(data.chat.state === 'ok' ? data.chat.data.messages : []);
  const targetLanguage = $derived(
    data.chat.state === 'ok' ? data.chat.data.target_language : languageState.selected,
  );
  const messages = $derived(buildFeed(history, live, local));

  const meOk = $derived(data.me.state === 'ok');
  const member = $derived(data.me.state === 'ok' ? data.me.data.member : false);
  const characterName = $derived(data.selectedCharacter?.name ?? (meOk ? 'Your character' : 'You'));

  const retryAfterS = $derived(
    rateLimitUntil === null ? 0 : Math.max(0, Math.ceil((rateLimitUntil - clock) / 1000)),
  );
  const gate = $derived(
    composerBlock({
      signedIn: true,
      member,
      muted,
      retryAfterS,
      text: draft,
      sending,
    }),
  );
  const blockMessage = $derived(composerBlockMessage(gate, retryAfterS));
  const sendsAs = $derived(previewLine(previewState));
  const commandHint = $derived(isCommandDraft(draft));

  const submission = createSubmissionTracker(() => crypto.randomUUID());

  const language = createLanguageController({
    initial: startLanguage,
    save: async (code) => {
      const outcome = await patchLanguage(code);
      return outcome.ok;
    },
    reload: async () => {
      // SSE rows carry the old translation target; the reloaded history is
      // the authoritative feed in the new language.
      live = [];
      await invalidateAll();
    },
    onChange: (snapshot) => {
      languageState = snapshot;
    },
  });

  const preview = createPreviewController({
    run: requestPreview,
    onChange: (snapshot) => {
      previewState = snapshot;
    },
  });

  function onLanguageChange(event: Event) {
    const value = (event.currentTarget as HTMLSelectElement).value;
    void language.select(normalizeLanguage(value));
  }

  function onInput(event: Event) {
    const value = (event.currentTarget as HTMLInputElement).value;
    draft = value;
    sendError = null;
    announceNote = null;
    preview.schedule(value);
  }

  function onKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      void send();
    }
  }

  async function send() {
    if (gate !== null || sending) return;
    const text = normalizeDraft(draft);
    if (!text) return;

    const clientId = submission.idFor(text);
    const previewResult =
      previewState.status === 'ready' && previewState.text === text ? previewState.result : null;
    local = [
      ...local,
      optimisticRow({
        text,
        clientId,
        characterName,
        timestamp: new Date().toISOString(),
        translatedText: previewResult?.translated_text ?? null,
      }),
    ];

    draft = '';
    preview.cancel();
    previewState = IDLE_PREVIEW;
    sendError = null;
    announceNote = null;
    sending = true;

    try {
      const outcome = await postChatSend(text, clientId);
      if (outcome.ok) {
        local = reconcileSend(local, outcome.data, clientId);
        submission.reset();
        if (outcome.data.delivered_as === 'announce') {
          announceNote = outcome.data.roster_stale
            ? 'Posted as an announcement — your online status could not be confirmed.'
            : 'Posted as an announcement because your character is offline.';
        }
      } else {
        // Roll back the echo and hand the text back so a retry is one click.
        local = local.filter((row) => row.client_id !== clientId);
        if (!draft) draft = text;
        if (outcome.code === 'muted') muted = true;
        if (outcome.code === 'rate_limited') {
          rateLimitUntil = Date.now() + Math.max(1, outcome.retryAfterS ?? 60) * 1000;
        }
        sendError = chatSendErrorMessage(outcome.code, outcome.retryAfterS);
        preview.schedule(text);
      }
    } finally {
      sending = false;
    }
  }

  const RETRY_DELAYS_MS = [1_000, 2_000, 4_000, 8_000, 15_000] as const;

  function reconnectStream() {
    status = 'connecting';
    reconnectNonce += 1;
  }

  function onLogScroll() {
    if (!logEl) return;
    nearBottom = logEl.scrollHeight - logEl.scrollTop - logEl.clientHeight < 60;
  }

  function jumpToLatest() {
    if (!logEl) return;
    logEl.scrollTop = logEl.scrollHeight;
    nearBottom = true;
  }

  onMount(() => () => preview.dispose());

  $effect(() => {
    // Reconnect whenever the saved language changes or the user clicks Reconnect.
    const _activeLanguage = languageState.saved;
    const _nonce = reconnectNonce;
    void _activeLanguage;
    void _nonce;

    let disposed = false;
    let attempt = 0;
    let source: EventSource | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    function openStream() {
      if (disposed) return;
      status = 'connecting';
      source = new EventSource('/chat/stream');
      source.onopen = () => {
        attempt = 0;
        status = 'live';
      };
      source.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data) as ChatRow;
          if (!message.text) return;
          live = [...live.slice(-199), message];
        } catch {
          // Ignore malformed frames; the stream keeps running.
        }
      };
      source.onerror = () => {
        source?.close();
        source = null;
        if (disposed) return;
        if (attempt < RETRY_DELAYS_MS.length) {
          const delay = RETRY_DELAYS_MS[attempt] ?? 15_000;
          attempt += 1;
          status = 'connecting';
          retryTimer = setTimeout(openStream, delay);
        } else {
          status = 'offline';
        }
      };
    }

    openStream();

    return () => {
      disposed = true;
      if (retryTimer !== null) clearTimeout(retryTimer);
      source?.close();
    };
  });

  // Follow new messages only while the reader is near the bottom of the log.
  $effect(() => {
    if (messages.length && logEl && nearBottom) {
      logEl.scrollTop = logEl.scrollHeight;
    }
  });

  // Tick the rate-limit countdown while one is active.
  $effect(() => {
    if (rateLimitUntil === null) return;
    const timer = setInterval(() => {
      clock = Date.now();
      if (rateLimitUntil !== null && clock >= rateLimitUntil) rateLimitUntil = null;
    }, 1000);
    return () => clearInterval(timer);
  });
</script>

<svelte:head><title>Chat · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-3xl space-y-4">
  <div class="flex flex-wrap items-end justify-between gap-3">
    <PageHeader title="Chat" description="Public in-game chat, translated into your language." />
    {#if data.chat.state === 'ok'}
      <div class="flex items-center gap-2 pb-1">
        <label for="chat-language" class="text-sm text-slate-400">Language</label>
        <select
          id="chat-language"
          data-testid="chat-language"
          class="rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-sm text-slate-100"
          value={languageState.selected}
          onchange={onLanguageChange}
          disabled={languageState.saving}
          aria-busy={languageState.saving}
        >
          {#each LANGUAGE_OPTIONS as option (option.value)}
            <option value={option.value}>{option.label}</option>
          {/each}
        </select>
        {#if languageState.saving}
          <span class="text-xs text-slate-400" role="status">Saving…</span>
        {/if}
      </div>
    {/if}
  </div>

  {#if languageState.error}
    <p class="state-error" role="alert" data-testid="chat-language-error">
      {languageState.error}
    </p>
  {/if}

  {#if data.chat.state !== 'ok'}
    <FetchError
      state={data.chat.state === 'error' ? 'error' : data.chat.state}
      resource="live chat"
      status={data.chat.state === 'error' ? data.chat.status : undefined}
    />
  {:else}
    <div class="flex flex-wrap items-center justify-between gap-2">
      <p
        class="flex items-center gap-2 text-sm text-slate-400"
        data-testid="chat-status"
        role="status"
      >
        <span
          class="inline-block h-2 w-2 rounded-full {status === 'live'
            ? 'bg-emerald-400'
            : status === 'connecting'
              ? 'bg-amber-400'
              : 'bg-slate-600'}"
          aria-hidden="true"
        ></span>
        {#if status === 'live'}
          Live · translating to {LANGUAGE_LABELS[languageState.selected]}
        {:else if status === 'connecting'}
          Connecting to live chat…
        {:else}
          Live updates unavailable — showing recent messages
        {/if}
      </p>
      {#if status === 'offline'}
        <button
          type="button"
          data-testid="chat-reconnect"
          onclick={reconnectStream}
          class="rounded-md border border-slate-700 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-800"
        >
          Reconnect
        </button>
      {/if}
    </div>

    {#if messages.length === 0}
      <EmptyState
        testid="chat-empty"
        message="No chat yet. New messages appear here as players talk in game."
      />
    {:else}
      <div class="max-h-[65vh] overflow-y-auto pr-1" bind:this={logEl} onscroll={onLogScroll}>
        <ChatFeed {messages} {targetLanguage} />
      </div>
      {#if !nearBottom}
        <div class="flex justify-end">
          <button
            type="button"
            data-testid="chat-jump-latest"
            onclick={jumpToLatest}
            class="rounded-md border border-slate-700 bg-slate-900 px-3 py-1 text-xs text-slate-200 hover:bg-slate-800"
          >
            Jump to latest
          </button>
        </div>
      {/if}
    {/if}
  {/if}

  {#if meOk}
    <form
      class="card space-y-2"
      data-testid="chat-composer"
      onsubmit={(event) => {
        event.preventDefault();
        void send();
      }}
    >
      <label for="chat-input" class="block text-sm font-medium text-slate-300">Message</label>
      <div class="flex flex-wrap items-start gap-2">
        <input
          id="chat-input"
          data-testid="chat-input"
          type="text"
          value={draft}
          oninput={onInput}
          onkeydown={onKeydown}
          maxlength={MAX_CHAT_LENGTH}
          autocomplete="off"
          enterkeyhint="send"
          placeholder={composerPlaceholder(languageState.selected)}
          aria-describedby="chat-counter chat-sends-as"
          class="min-w-0 flex-1 rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
        />
        <button
          type="submit"
          data-testid="chat-send"
          disabled={gate !== null}
          aria-busy={sending}
          class="rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {sending ? 'Sending…' : 'Send'}
        </button>
      </div>

      <div class="flex flex-wrap items-baseline justify-between gap-2 text-xs">
        <span
          id="chat-sends-as"
          data-testid="chat-sends-as"
          class="text-slate-400"
          aria-live="polite"
        >
          {sendsAs ?? ''}
        </span>
        <span
          id="chat-counter"
          data-testid="chat-counter"
          aria-live="polite"
          class="tabular-nums {draft.length > MAX_CHAT_LENGTH ? 'text-rose-300' : 'text-slate-400'}"
        >
          {draft.length}/{MAX_CHAT_LENGTH}
        </span>
      </div>

      {#if commandHint}
        <p id="chat-hint" class="text-xs text-amber-300" data-testid="chat-command-hint">
          Commands are not available here; use the in-game chat.
        </p>
      {/if}

      {#if blockMessage && gate !== 'command' && gate !== 'empty'}
        <p id="chat-reason" class="text-xs text-slate-400" data-testid="chat-reason">
          {blockMessage}
        </p>
      {/if}

      {#if previewState.status === 'error'}
        <p class="text-xs text-slate-400" data-testid="chat-preview-error">
          Translation preview unavailable — your message will still be sent.
        </p>
      {/if}

      {#if sendError}
        <p
          class="text-sm text-rose-300"
          role="alert"
          aria-live="assertive"
          data-testid="chat-error"
        >
          {sendError}
        </p>
      {/if}

      {#if announceNote}
        <p class="text-xs text-slate-400" role="status" data-testid="chat-announce-note">
          {announceNote}
        </p>
      {/if}
    </form>
  {/if}
</section>
