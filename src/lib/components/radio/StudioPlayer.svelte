<script lang="ts">
  import { enhance } from '$app/forms';
  import type { SubmitFunction } from '@sveltejs/kit';
  import type { RadioStateResponse } from '$lib/api/types/radio';
  import Card from '$lib/components/ui/Card.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import { radioPlayer } from '$lib/stores/radioPlayer.svelte';

  export interface StudioActionState {
    action?: string;
    ok?: boolean;
    error?: string;
    vote?: string;
    song_title?: string | null;
    like_count?: number | null;
    title?: string | null;
  }

  let {
    radio,
    isAdmin = false,
    form = null,
    onActionComplete,
  }: {
    radio: RadioStateResponse;
    isAdmin?: boolean;
    form?: StudioActionState | null;
    onActionComplete?: () => void | Promise<void>;
  } = $props();

  let pendingAction = $state<string | null>(null);

  const nowPlaying = $derived(radio.now_playing);
  const isPlayingTrack = $derived(
    Boolean(radio.online && nowPlaying?.playing && nowPlaying?.song_title),
  );
  const volumePercent = $derived(Math.round(radioPlayer.volume * 100));

  function handleVolumeInput(event: Event): void {
    const raw = Number((event.currentTarget as HTMLInputElement).value);
    radioPlayer.setVolume(raw);
    if (raw > 0 && radioPlayer.muted) {
      radioPlayer.setMuted(false);
    }
  }

  function enhanceAction(actionName: string): SubmitFunction {
    return () => {
      pendingAction = actionName;
      return async ({ result, update }) => {
        try {
          await update({ reset: false });
          if (result.type === 'success' && onActionComplete) {
            await onActionComplete();
          }
        } finally {
          pendingAction = null;
        }
      };
    };
  }

  function formatErrorMessage(code: string | undefined): string {
    switch (code) {
      case 'nothing playing':
        return 'No track is currently playing to vote on.';
      case 'cannot identify song':
        return 'Current audio could not be identified as a votable song.';
      case 'radio_unavailable':
        return 'Radio station is temporarily unreachable.';
      case 'invalid_vote':
        return 'Invalid vote action.';
      default:
        return code || 'Action could not be completed.';
    }
  }

  const studioFeedback = $derived.by(() => {
    if (!form) return null;
    if (form.action === 'vote' || form.action === 'skip' || form.action === 'queueTrending') {
      if (form.ok) {
        if (form.action === 'vote') {
          return {
            kind: 'ok' as const,
            text:
              form.vote === 'like'
                ? `Liked${form.song_title ? ` "${form.song_title}"` : ''}.`
                : `Disliked${form.song_title ? ` "${form.song_title}"` : ''}.`,
          };
        }
        if (form.action === 'skip') {
          return { kind: 'ok' as const, text: 'Skipped current track.' };
        }
        if (form.action === 'queueTrending') {
          return {
            kind: 'ok' as const,
            text: form.title ? `Queued trending track "${form.title}".` : 'Queued trending track.',
          };
        }
      }
      if (form.error) {
        return { kind: 'error' as const, text: formatErrorMessage(form.error) };
      }
    }
    return null;
  });
</script>

<Card testid="studio-player" label="AMC Radio Studio Player">
  <div class="flex flex-col gap-5">
    <!-- Top bar: On-air indicator + listener count + stream controls -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap items-center gap-2.5">
        {#if radio.online}
          <StatusBadge tone="ok" testid="radio-status-badge">
            <span class="bg-ok h-2 w-2 rounded-full" aria-hidden="true"></span>
            On air
          </StatusBadge>
        {:else}
          <StatusBadge tone="warn" testid="radio-status-badge">
            <span class="bg-warn h-2 w-2 rounded-full" aria-hidden="true"></span>
            Metadata offline
          </StatusBadge>
        {/if}

        <span
          class="border-rule-strong bg-panel text-fg-secondary inline-flex items-center gap-1.5 rounded-[2px] border-l-2 px-2.5 py-0.5 text-xs tabular-nums"
          data-testid="radio-listeners"
        >
          <span aria-hidden="true">🎧</span>
          {radio.listeners}
          {radio.listeners === 1 ? 'listener' : 'listeners'}
        </span>
      </div>

      <!-- Audio stream transport -->
      <div class="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onclick={() => radioPlayer.toggle()}
          data-testid="studio-play-toggle"
          aria-pressed={radioPlayer.playing}
          class="btn-primary"
        >
          {#if radioPlayer.connecting}
            <span class="bg-on-accent h-2 w-2 animate-pulse rounded-full" aria-hidden="true"></span>
            Connecting…
          {:else if radioPlayer.playing}
            <svg class="h-4 w-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <rect x="3" y="2.5" width="3.5" height="11" rx="0.75" />
              <rect x="9.5" y="2.5" width="3.5" height="11" rx="0.75" />
            </svg>
            Pause Stream
          {:else}
            <svg class="h-4 w-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path
                d="M4.25 2.75a.75.75 0 0 1 1.13-.65l8.25 5.25a.75.75 0 0 1 0 1.3l-8.25 5.25a.75.75 0 0 1-1.13-.65V2.75Z"
              />
            </svg>
            Tune In Live
          {/if}
        </button>

        <button
          type="button"
          onclick={() => radioPlayer.setMuted(!radioPlayer.muted)}
          aria-pressed={radioPlayer.muted}
          aria-label={radioPlayer.muted ? 'Unmute radio stream' : 'Mute radio stream'}
          data-testid="studio-mute-toggle"
          class="btn-secondary px-3 py-1.5 text-xs"
        >
          {radioPlayer.muted ? 'Unmute' : 'Mute'}
        </button>

        <label class="text-fg-muted flex items-center gap-2 text-xs">
          <span class="sr-only">Stream volume</span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={radioPlayer.muted ? 0 : radioPlayer.volume}
            oninput={handleVolumeInput}
            aria-label="Stream volume"
            data-testid="studio-volume"
            class="accent-accent h-1.5 w-24 cursor-pointer"
          />
          <span class="w-8 text-right font-mono tabular-nums"
            >{radioPlayer.muted ? '0%' : `${volumePercent}%`}</span
          >
        </label>
      </div>
    </div>

    {#if radioPlayer.error}
      <p class="state-error" role="alert" data-testid="studio-stream-error">
        {radioPlayer.error}
      </p>
    {/if}

    <!-- Now Playing showcase -->
    <div class="border-accent bg-panel border-l-2 p-4" data-testid="now-playing-card">
      <p class="text-fg-muted text-xs font-medium">Now playing</p>

      {#if isPlayingTrack && nowPlaying}
        <div class="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div class="min-w-0 space-y-1.5">
            <h2
              class="text-fg truncate text-lg font-semibold"
              title={nowPlaying.song_title ?? undefined}
              data-testid="now-playing-title"
            >
              {nowPlaying.song_title}
            </h2>
            <div class="text-fg-secondary flex flex-wrap items-center gap-2 text-xs">
              {#if nowPlaying.requester}
                <StatusBadge tone="info" testid="now-playing-requester">
                  Requested by {nowPlaying.requester}
                </StatusBadge>
              {/if}
              {#if nowPlaying.folder}
                <StatusBadge tone="neutral" testid="now-playing-folder">
                  {nowPlaying.folder}
                </StatusBadge>
              {/if}
              <StatusBadge tone="ok" testid="now-playing-likes">
                ♥ {nowPlaying.like_count}
                {nowPlaying.like_count === 1 ? 'like' : 'likes'}
              </StatusBadge>
            </div>
          </div>

          <div class="flex shrink-0 flex-wrap items-center gap-2">
            <form method="post" action="?/vote" use:enhance={enhanceAction('like')}>
              <input type="hidden" name="vote" value="like" />
              <button
                type="submit"
                disabled={pendingAction !== null}
                data-testid="vote-like-btn"
                class="border-ok-line bg-ok-soft text-ok inline-flex items-center gap-1.5 rounded-[2px] border px-3 py-1.5 text-xs font-medium transition hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-50"
              >
                👍 Like
              </button>
            </form>

            <form method="post" action="?/vote" use:enhance={enhanceAction('dislike')}>
              <input type="hidden" name="vote" value="dislike" />
              <button
                type="submit"
                disabled={pendingAction !== null}
                data-testid="vote-dislike-btn"
                class="border-danger-line bg-danger-soft text-danger inline-flex items-center gap-1.5 rounded-[2px] border px-3 py-1.5 text-xs font-medium transition hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-50"
              >
                👎 Dislike
              </button>
            </form>
          </div>
        </div>
      {:else}
        <p class="text-fg-muted mt-2 text-sm" data-testid="now-playing-empty">
          {#if !radio.online}
            Live track metadata is currently unavailable. You can still tune into the audio stream
            or browse recent requests below.
          {:else}
            No track metadata is available right now.
          {/if}
        </p>
      {/if}

      {#if isAdmin}
        <div
          class="border-rule mt-4 flex flex-wrap items-center gap-2 border-t pt-3"
          data-testid="radio-admin-controls"
        >
          <span class="text-fg-muted text-xs font-medium">DJ / Admin Controls:</span>
          <form method="post" action="?/skip" use:enhance={enhanceAction('skip')}>
            <button
              type="submit"
              disabled={!radio.online || pendingAction !== null}
              data-testid="admin-skip-btn"
              class="border-warn-line bg-warn-soft text-warn rounded-[2px] border px-3 py-1.5 text-xs font-medium transition hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {pendingAction === 'skip' ? 'Skipping…' : '⏭ Skip Track'}
            </button>
          </form>

          <form method="post" action="?/queueTrending" use:enhance={enhanceAction('queueTrending')}>
            <button
              type="submit"
              disabled={!radio.online || pendingAction !== null}
              data-testid="admin-trending-btn"
              class="border-info-line bg-info-soft text-info rounded-[2px] border px-3 py-1.5 text-xs font-medium transition hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {pendingAction === 'queueTrending' ? 'Queueing…' : '🔥 Queue Trending'}
            </button>
          </form>
        </div>
      {/if}
    </div>

    {#if studioFeedback}
      <p
        role={studioFeedback.kind === 'error' ? 'alert' : 'status'}
        data-testid="studio-action-feedback"
        class={studioFeedback.kind === 'error'
          ? 'state-error'
          : 'border-ok bg-ok-soft text-ok border-l-2 px-4 py-3 text-sm'}
      >
        {studioFeedback.text}
      </p>
    {/if}
  </div>
</Card>
