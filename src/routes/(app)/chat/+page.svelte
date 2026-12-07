<script lang="ts">
  import { replaceState } from '$app/navigation';
  import { page } from '$app/state';
  import { onMount, untrack } from 'svelte';
  import ChatFeed from '$lib/components/chat/ChatFeed.svelte';
  import FetchError from '$lib/components/FetchError.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import {
    CHAT_LANGUAGES,
    CHAT_OUTGOING_STORAGE_KEY,
    CHAT_TARGET_COOKIE,
    CHAT_TARGET_STORAGE_KEY,
    IDLE_PREVIEW,
    LANGUAGE_LABELS,
    MAX_CHAT_LENGTH,
    OUTGOING_LANGUAGES,
    buildFeed,
    chatSendErrorMessage,
    composerBlock,
    composerBlockMessage,
    composerPlaceholder,
    createLanguageController,
    createPreviewController,
    createSubmissionTracker,
    filterChatMessages,
    isCommandDraft,
    normalizeDraft,
    normalizeLanguage,
    optimisticRow,
    parseChatTarget,
    previewLine,
    reconcileSend,
    type ChatTargetCode,
    type LanguageSnapshot,
    type PreviewSnapshot,
  } from '$lib/chat/composer';
  import { fetchPreview, patchLanguage, sendMessage } from '$lib/chat/transport';
  import type { ChatHistoryResponse, ChatRow } from '$lib/types';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  function resolveServerTarget(): ChatTargetCode {
    if (data.targetLanguage) return normalizeLanguage(data.targetLanguage);
    if (data.chat.state === 'ok') return normalizeLanguage(data.chat.data.target_language);
    if (data.settings.state === 'ok') return normalizeLanguage(data.settings.data.language);
    return 'en';
  }

  const serverTarget = $derived(resolveServerTarget());
  const initialTarget = untrack(() => resolveServerTarget());

  let live = $state<ChatRow[]>([]);
  let local = $state<ChatRow[]>([]);
  let status = $state<'connecting' | 'live' | 'offline'>('connecting');
  let reconnectNonce = $state(0);
  let logEl = $state<HTMLDivElement | null>(null);
  let nearBottom = $state(true);
  let seenCount = $state(0);

  let showOriginals = $state(false);
  let filterQuery = $state('');
  let outgoingLanguage = $state<ChatTargetCode>('en');

  let draft = $state('');
  let sending = $state(false);
  let muted = $state(false);
  let rateLimitUntil = $state<number | null>(null);
  let clock = $state(Date.now());
  let sendError = $state<string | null>(null);
  let announceNote = $state<string | null>(null);
  let previewState = $state<PreviewSnapshot>(IDLE_PREVIEW);
  let languageState = $state<LanguageSnapshot>({
    selected: initialTarget,
    saved: initialTarget,
    saving: false,
    error: null,
  });

  let hydratedChat = $state.raw<{ ssrRef: typeof data.chat; data: ChatHistoryResponse } | null>(
    null,
  );
  let hydrating = $state(false);
  let historyReqId = 0;

  const activeChat = $derived(
    hydratedChat && hydratedChat.ssrRef === data.chat
      ? hydratedChat.data
      : data.chat.state === 'ok'
        ? data.chat.data
        : null,
  );
  const history = $derived<ChatRow[]>(activeChat ? activeChat.messages : []);
  const targetLanguage = $derived(
    activeChat ? normalizeLanguage(activeChat.target_language) : languageState.selected,
  );
  const messages = $derived(buildFeed(history, live, local));
  const filteredMessages = $derived(filterChatMessages(messages, filterQuery));
  const isFiltering = $derived(filterQuery.trim().length > 0);
  const unreadCount = $derived(nearBottom ? 0 : Math.max(0, filteredMessages.length - seenCount));

  const meOk = $derived(data.me.state === 'ok');
  const member = $derived(data.me.state === 'ok' ? data.me.data.member : false);
  const hasCharacter = $derived(Boolean(data.selectedCharacter));
  const characterName = $derived(data.selectedCharacter?.name ?? (meOk ? 'Your character' : 'You'));
  const isCharacterOnline = $derived(data.isCharacterOnline ?? data.presence?.online ?? null);

  const retryAfterS = $derived(
    rateLimitUntil === null ? 0 : Math.max(0, Math.ceil((rateLimitUntil - clock) / 1000)),
  );
  const gate = $derived(
    composerBlock({
      signedIn: true,
      member,
      hasCharacter,
      muted,
      retryAfterS,
      text: draft,
      sending,
    }),
  );
  const blockMessage = $derived(composerBlockMessage(gate, retryAfterS));
  const sendsAs = $derived(previewLine(previewState, outgoingLanguage));
  const commandHint = $derived(isCommandDraft(draft));

  const submission = createSubmissionTracker(() => crypto.randomUUID());

  async function loadTranslatedHistory(
    target: ChatTargetCode,
    options: { resetLive?: boolean } = {},
  ): Promise<void> {
    const reqId = ++historyReqId;
    const ssrRef = data.chat;
    hydrating = true;
    try {
      const response = await fetch(`/chat/history?target=${encodeURIComponent(target)}`, {
        headers: { accept: 'application/json' },
      });
      if (!response.ok) return;
      const payload = (await response.json()) as ChatHistoryResponse;
      if (reqId !== historyReqId) return;
      if (options.resetLive) {
        // SSE rows carry the old translation target; reset only on explicit target change.
        live = [];
        nearBottom = true;
        seenCount = 0;
      }
      hydratedChat = { ssrRef, data: payload };
    } catch {
      // Keep SSR cached messages visible if background hydration fails.
    } finally {
      if (reqId === historyReqId) {
        hydrating = false;
      }
    }
  }

  const language = createLanguageController({
    initial: initialTarget,
    save: async (code) => {
      const outcome = await patchLanguage(code);
      if (outcome.ok) {
        try {
          localStorage.setItem(CHAT_TARGET_STORAGE_KEY, code);
        } catch {
          // Ignore storage access failures.
        }
      }
      return outcome.ok;
    },
    reload: async (next) => {
      await loadTranslatedHistory(next, { resetLive: true });
      if (page.url.searchParams.has('target')) {
        const cleanUrl = new URL(page.url);
        cleanUrl.searchParams.delete('target');
        replaceState(cleanUrl.pathname + cleanUrl.search, page.state);
      }
    },
    onChange: (snapshot) => {
      languageState = snapshot;
    },
  });

  const preview = createPreviewController({
    run: (text, signal) => fetchPreview(text, outgoingLanguage, signal),
    onChange: (snapshot) => {
      previewState = snapshot;
    },
  });

  function onLanguageChange(event: Event) {
    const value = (event.currentTarget as HTMLSelectElement).value;
    void language.select(normalizeLanguage(value));
  }

  function onOutgoingLanguageChange(event: Event) {
    const next = normalizeLanguage((event.currentTarget as HTMLSelectElement).value);
    outgoingLanguage = next;
    try {
      localStorage.setItem(CHAT_OUTGOING_STORAGE_KEY, next);
    } catch {
      // Ignore storage access failures.
    }
    previewState = IDLE_PREVIEW;
    if (normalizeDraft(draft).length > 0) {
      preview.schedule(draft);
    }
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

    const targetLang = outgoingLanguage;
    const clientId = submission.idFor(`${targetLang}:${text}`);
    const previewResult =
      previewState.status === 'ready' && previewState.text === text ? previewState.result : null;
    local = [
      ...local,
      optimisticRow({
        text,
        clientId,
        characterName,
        timestamp: new Date().toISOString(),
        translatedText: targetLang === 'off' ? null : (previewResult?.translated_text ?? null),
        sentTarget: targetLang,
      }),
    ];

    draft = '';
    preview.cancel();
    previewState = IDLE_PREVIEW;
    sendError = null;
    announceNote = null;
    sending = true;

    try {
      const outcome = await sendMessage(text, clientId, targetLang);
      if (outcome.ok) {
        local = reconcileSend(local, outcome.data, clientId, undefined, targetLang);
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
    const isNear = logEl.scrollHeight - logEl.scrollTop - logEl.clientHeight < 60;
    nearBottom = isNear;
    if (isNear) {
      seenCount = filteredMessages.length;
    }
  }

  function jumpToLatest() {
    if (!logEl) return;
    logEl.scrollTop = logEl.scrollHeight;
    nearBottom = true;
    seenCount = filteredMessages.length;
  }

  onMount(() => {
    try {
      const savedOutgoing = parseChatTarget(localStorage.getItem(CHAT_OUTGOING_STORAGE_KEY));
      if (savedOutgoing) outgoingLanguage = savedOutgoing;

      const hasTargetCookie = document.cookie
        .split(';')
        .some((part) => part.trim().startsWith(`${CHAT_TARGET_COOKIE}=`));
      const savedRead = parseChatTarget(localStorage.getItem(CHAT_TARGET_STORAGE_KEY));
      const restoringSaved = Boolean(
        savedRead &&
        !hasTargetCookie &&
        !page.url.searchParams.has('target') &&
        savedRead !== serverTarget,
      );
      if (restoringSaved && savedRead) {
        void language.select(savedRead);
      } else if (data.chat.state === 'ok' && data.chat.data.has_pending_translations) {
        void loadTranslatedHistory(initialTarget, { resetLive: false });
      }
    } catch {
      if (data.chat.state === 'ok' && data.chat.data.has_pending_translations) {
        void loadTranslatedHistory(initialTarget, { resetLive: false });
      }
    }

    return () => preview.dispose();
  });

  // Reactively track server-provided target changes unless manually overridden.
  $effect(() => {
    language.sync(serverTarget);
  });

  $effect(() => {
    // Reconnect whenever the saved language changes or the user clicks Reconnect.
    const activeLanguage = languageState.saved;
    const _nonce = reconnectNonce;
    void _nonce;

    let disposed = false;
    let attempt = 0;
    let source: EventSource | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    function openStream() {
      if (disposed) return;
      status = 'connecting';
      source = new EventSource(`/chat/stream?target=${encodeURIComponent(activeLanguage)}`);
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
    const count = filteredMessages.length;
    if (nearBottom) {
      seenCount = count;
      if (count > 0 && logEl) {
        logEl.scrollTop = logEl.scrollHeight;
      }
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

<section class="mx-auto flex max-w-5xl flex-col gap-3">
  <PageHeader
    title="Chat"
    description="Live in-game &amp; Discord translation-channel chat with outgoing composer."
  />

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
    <!-- Cohesive top toolbar -->
    <div
      class="border-rule-strong bg-panel flex flex-wrap items-center justify-between gap-3 border-t border-b px-3 py-2.5"
    >
      <div class="flex min-w-0 flex-wrap items-center gap-2.5">
        <p
          class="text-fg-secondary flex items-center gap-2 text-xs font-medium"
          data-testid="chat-status"
          role="status"
        >
          <span
            class="inline-block h-2 w-2 shrink-0 rounded-full {status === 'live'
              ? 'bg-ok'
              : status === 'connecting'
                ? 'bg-warn'
                : 'bg-rule-strong'}"
            aria-hidden="true"
          ></span>
          {#if status === 'live'}
            <span>
              Live · {languageState.saved === 'off'
                ? 'original text'
                : `translating to ${LANGUAGE_LABELS[languageState.saved]}`}
            </span>
          {:else if status === 'connecting'}
            <span>Connecting…</span>
          {:else}
            <span>Offline — showing recent messages</span>
          {/if}
        </p>

        {#if status === 'offline'}
          <button
            type="button"
            data-testid="chat-reconnect"
            onclick={reconnectStream}
            class="btn-secondary px-2 py-0.5 text-xs"
          >
            Reconnect
          </button>
        {/if}

        {#if languageState.saving || hydrating}
          <span
            class="text-fg-muted font-mono text-xs"
            role="status"
            data-testid="chat-translating-status"
          >
            Translating feed…
          </span>
        {/if}
      </div>

      <div class="flex min-w-0 flex-wrap items-center gap-2">
        <div class="flex items-center gap-1.5">
          <label for="chat-language" class="text-fg-muted text-xs whitespace-nowrap">
            Read chat in
          </label>
          <select
            id="chat-language"
            data-testid="chat-language"
            class="input-select py-1 text-xs"
            value={languageState.selected}
            onchange={onLanguageChange}
            disabled={languageState.saving}
            aria-busy={languageState.saving}
          >
            {#each CHAT_LANGUAGES as option (option.value)}
              <option value={option.value}>{option.label}</option>
            {/each}
          </select>
        </div>

        <button
          type="button"
          data-testid="chat-show-originals"
          aria-pressed={showOriginals}
          onclick={() => (showOriginals = !showOriginals)}
          class="rounded-[2px] border px-2.5 py-1 text-xs font-medium transition-colors {showOriginals
            ? 'border-accent bg-accent-soft text-fg'
            : 'border-rule-strong bg-sunk text-fg-secondary hover:bg-hover hover:text-fg'}"
        >
          Show originals
        </button>

        <div class="flex items-center gap-1.5">
          <label for="chat-filter" class="sr-only">Filter messages</label>
          <input
            id="chat-filter"
            data-testid="chat-filter"
            type="search"
            bind:value={filterQuery}
            placeholder="Filter messages…"
            class="input-field w-40 py-1 text-xs sm:w-48"
          />
          {#if isFiltering}
            <span
              class="text-fg-muted font-mono text-[11px] tabular-nums"
              data-testid="chat-filter-count"
            >
              {filteredMessages.length}/{messages.length}
            </span>
            <button
              type="button"
              data-testid="chat-filter-clear"
              onclick={() => (filterQuery = '')}
              class="text-fg-muted hover:text-fg text-xs underline underline-offset-2"
            >
              Clear
            </button>
          {/if}
        </div>
      </div>
    </div>

    <!-- Feed area -->
    {#if messages.length === 0}
      <EmptyState
        testid="chat-empty"
        message="No chat yet. New messages appear here as players talk in game."
      />
    {:else if filteredMessages.length === 0}
      <div
        class="state-empty flex flex-wrap items-center justify-between gap-2"
        data-testid="chat-filter-empty"
      >
        <span>No messages match “{filterQuery.trim()}”.</span>
        <button
          type="button"
          onclick={() => (filterQuery = '')}
          class="btn-secondary px-2.5 py-1 text-xs"
        >
          Clear filter
        </button>
      </div>
    {:else}
      <div class="border-rule bg-canvas relative border-b">
        <div
          class="max-h-[60vh] min-h-[16rem] overflow-y-auto"
          bind:this={logEl}
          onscroll={onLogScroll}
        >
          <ChatFeed messages={filteredMessages} {targetLanguage} {showOriginals} />
        </div>

        {#if !nearBottom}
          <div class="pointer-events-none absolute right-3 bottom-3 flex justify-end">
            <button
              type="button"
              data-testid="chat-jump-latest"
              onclick={jumpToLatest}
              class="btn-primary pointer-events-auto px-3 py-1 text-xs"
            >
              {unreadCount > 0
                ? `${unreadCount} new message${unreadCount === 1 ? '' : 's'} ↓`
                : 'Jump to latest ↓'}
            </button>
          </div>
        {/if}
      </div>
    {/if}
  {/if}

  <!-- Docked Composer -->
  {#if meOk}
    <form
      class="border-rule-strong bg-panel space-y-2.5 border-t border-b px-4 py-3"
      data-testid="chat-composer"
      onsubmit={(event) => {
        event.preventDefault();
        void send();
      }}
    >
      <!-- Context strip -->
      <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div class="flex flex-wrap items-center gap-2" data-testid="chat-composer-presence">
          <span class="text-fg-secondary">
            Sending as <strong class="text-fg font-semibold">{characterName}</strong>
          </span>
          {#if !hasCharacter}
            <StatusBadge tone="warn">No character selected</StatusBadge>
          {:else if isCharacterOnline === true}
            <StatusBadge tone="ok">In game — character chat</StatusBadge>
          {:else if isCharacterOnline === false}
            <StatusBadge tone="warn">Offline — server announcement</StatusBadge>
          {:else}
            <StatusBadge tone="neutral">Announcement fallback if offline</StatusBadge>
          {/if}
        </div>

        <div class="flex items-center gap-1.5">
          <label for="chat-outgoing-language" class="text-fg-muted text-xs whitespace-nowrap">
            Translate outgoing to
          </label>
          <select
            id="chat-outgoing-language"
            data-testid="chat-outgoing-language"
            class="input-select py-1 text-xs"
            value={outgoingLanguage}
            onchange={onOutgoingLanguageChange}
            disabled={!hasCharacter || !member}
          >
            {#each OUTGOING_LANGUAGES as option (option.value)}
              <option value={option.value}>{option.label}</option>
            {/each}
          </select>
        </div>
      </div>

      <div class="flex flex-wrap items-start gap-2">
        <label for="chat-input" class="sr-only">Message</label>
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
          disabled={!hasCharacter || !member}
          placeholder={composerPlaceholder(outgoingLanguage)}
          aria-describedby="chat-counter chat-sends-as"
          class="input-field min-w-0 flex-1 text-sm"
        />
        <button
          type="submit"
          data-testid="chat-send"
          disabled={gate !== null}
          aria-busy={sending}
          class="btn-primary"
        >
          {sending ? 'Sending…' : 'Send'}
        </button>
      </div>

      <div class="flex flex-wrap items-baseline justify-between gap-2 text-xs">
        <span
          id="chat-sends-as"
          data-testid="chat-sends-as"
          class="text-fg-muted min-w-0 break-words"
          aria-live="polite"
        >
          {#if sendsAs}
            {sendsAs}
          {:else if previewState.status === 'pending' && outgoingLanguage !== 'off'}
            Translating preview…
          {:else if previewState.status === 'pending' && outgoingLanguage === 'off'}
            Sends as typed
          {/if}
        </span>
        <span
          id="chat-counter"
          data-testid="chat-counter"
          aria-live="polite"
          class="font-mono tabular-nums {draft.length > MAX_CHAT_LENGTH
            ? 'text-danger'
            : 'text-fg-muted'}"
        >
          {draft.length}/{MAX_CHAT_LENGTH}
        </span>
      </div>

      {#if commandHint}
        <p id="chat-hint" class="text-warn text-xs" data-testid="chat-command-hint">
          Commands are not available here; use the in-game chat.
        </p>
      {/if}

      {#if blockMessage && gate !== 'command' && gate !== 'empty'}
        <p id="chat-reason" class="text-fg-muted text-xs" data-testid="chat-reason">
          {blockMessage}
        </p>
      {/if}

      {#if previewState.status === 'error'}
        <p class="text-fg-muted text-xs" data-testid="chat-preview-error">
          Translation preview unavailable — your message will still be sent.
        </p>
      {/if}

      {#if sendError}
        <p class="text-danger text-sm" role="alert" aria-live="assertive" data-testid="chat-error">
          {sendError}
        </p>
      {/if}

      {#if announceNote}
        <p class="text-fg-muted text-xs" role="status" data-testid="chat-announce-note">
          {announceNote}
        </p>
      {/if}
    </form>
  {/if}
</section>
