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
            <span class="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true"></span>
            ON AIR
          </StatusBadge>
        {:else}
          <StatusBadge tone="warn" testid="radio-status-badge">
            <span class="h-2 w-2 rounded-full bg-amber-400" aria-hidden="true"></span>
            METADATA OFFLINE
          </StatusBadge>
        {/if}

        <span
          class="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 text-xs text-slate-300 tabular-nums"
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
          class="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
        >
          {#if radioPlayer.connecting}
            <span class="h-2.5 w-2.5 animate-pulse rounded-full bg-slate-950" aria-hidden="true"
            ></span>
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
          class="rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-800"
        >
          {radioPlayer.muted ? 'Unmute' : 'Mute'}
        </button>

        <label class="flex items-center gap-2 text-xs text-slate-400">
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
            class="h-1.5 w-24 cursor-pointer accent-sky-400"
          />
          <span class="w-8 text-right tabular-nums"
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
    <div
      class="rounded-xl border border-slate-800 bg-slate-950/70 p-4"
      data-testid="now-playing-card"
    >
      <p class="text-xs font-medium tracking-wider text-slate-400 uppercase">Now Playing</p>

      {#if isPlayingTrack && nowPlaying}
        <div class="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div class="min-w-0 space-y-1.5">
            <h2
              class="truncate text-lg font-semibold text-slate-100"
              title={nowPlaying.song_title ?? undefined}
              data-testid="now-playing-title"
            >
              {nowPlaying.song_title}
            </h2>
            <div class="flex flex-wrap items-center gap-2 text-xs text-slate-300">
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
                class="inline-flex items-center gap-1.5 rounded-lg border border-emerald-800 bg-emerald-950/60 px-3 py-1.5 text-xs font-medium text-emerald-200 transition hover:bg-emerald-900/70 disabled:cursor-not-allowed disabled:opacity-50"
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
                class="inline-flex items-center gap-1.5 rounded-lg border border-rose-800 bg-rose-950/60 px-3 py-1.5 text-xs font-medium text-rose-200 transition hover:bg-rose-900/70 disabled:cursor-not-allowed disabled:opacity-50"
              >
                👎 Dislike
              </button>
            </form>
          </div>
        </div>
      {:else}
        <p class="mt-2 text-sm text-slate-400" data-testid="now-playing-empty">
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
          class="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-3"
          data-testid="radio-admin-controls"
        >
          <span class="text-xs font-medium text-slate-400">DJ / Admin Controls:</span>
          <form method="post" action="?/skip" use:enhance={enhanceAction('skip')}>
            <button
              type="submit"
              disabled={!radio.online || pendingAction !== null}
              data-testid="admin-skip-btn"
              class="rounded-md border border-amber-700 bg-amber-950/50 px-3 py-1.5 text-xs font-medium text-amber-200 transition hover:bg-amber-900/60 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {pendingAction === 'skip' ? 'Skipping…' : '⏭ Skip Track'}
            </button>
          </form>

          <form method="post" action="?/queueTrending" use:enhance={enhanceAction('queueTrending')}>
            <button
              type="submit"
              disabled={!radio.online || pendingAction !== null}
              data-testid="admin-trending-btn"
              class="rounded-md border border-sky-700 bg-sky-950/50 px-3 py-1.5 text-xs font-medium text-sky-200 transition hover:bg-sky-900/60 disabled:cursor-not-allowed disabled:opacity-50"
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
          : 'rounded-lg border border-emerald-800 bg-emerald-950/40 px-3 py-2 text-sm text-emerald-200'}
      >
        {studioFeedback.text}
      </p>
    {/if}
  </div>
</Card>
