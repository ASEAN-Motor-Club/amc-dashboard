<script lang="ts">
  import type { RadioStateResponse } from '$lib/api/types/radio';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import { radioPlayer } from '$lib/stores/radioPlayer.svelte';

  let { radio = null }: { radio?: RadioStateResponse | null } = $props();

  $effect(() => {
    if (!radio) return;
    radioPlayer.updateMetadata({
      songTitle: radio.now_playing?.playing ? (radio.now_playing.song_title ?? null) : null,
      requester: radio.now_playing?.playing ? (radio.now_playing.requester ?? null) : null,
      listeners: radio.listeners,
    });
  });

  const isOnline = $derived(radio?.online ?? false);
  const trackTitle = $derived(
    radioPlayer.songTitle ??
      (radio?.now_playing?.playing ? (radio.now_playing.song_title ?? 'Live broadcast') : null) ??
      'Radio ASEAN Stream',
  );
  const requester = $derived(
    radioPlayer.requester ??
      (radio?.now_playing?.playing ? (radio.now_playing.requester ?? null) : null),
  );
  const listeners = $derived(radioPlayer.listeners ?? radio?.listeners ?? null);
</script>

<section class="card" aria-label="Live AMC Radio" data-testid="cockpit-radio-card">
  <div class="flex items-center justify-between gap-2">
    <div class="flex items-center gap-2">
      <h2 class="card-title">AMC Radio</h2>
      <StatusBadge tone={radioPlayer.playing || isOnline ? 'ok' : 'neutral'}>
        {radioPlayer.playing ? 'Playing' : isOnline ? 'On air' : 'Stream'}
      </StatusBadge>
    </div>
    <a href="/radio" class="text-accent hover:text-accent-hover text-sm">Studio</a>
  </div>

  <div class="border-accent bg-panel mt-3 flex items-center gap-3 border-l-2 p-3">
    <button
      type="button"
      onclick={() => radioPlayer.toggle()}
      aria-label={radioPlayer.playing || radioPlayer.connecting
        ? 'Pause AMC Radio'
        : 'Play AMC Radio'}
      aria-pressed={radioPlayer.playing}
      data-testid="cockpit-radio-toggle"
      class="bg-accent-soft text-accent hover:bg-active inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[2px] transition"
    >
      {#if radioPlayer.connecting}
        <span class="bg-accent h-2.5 w-2.5 animate-pulse rounded-[1px]" aria-hidden="true"></span>
      {:else if radioPlayer.playing}
        <svg class="h-4 w-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <rect x="3" y="2.5" width="3.5" height="11" rx="0.75" />
          <rect x="9.5" y="2.5" width="3.5" height="11" rx="0.75" />
        </svg>
      {:else}
        <svg class="h-4 w-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <path
            d="M4.25 2.75a.75.75 0 0 1 1.13-.65l8.25 5.25a.75.75 0 0 1 0 1.3l-8.25 5.25a.75.75 0 0 1-1.13-.65V2.75Z"
          />
        </svg>
      {/if}
    </button>

    <div class="min-w-0 flex-1">
      <p class="text-fg truncate text-sm font-medium" data-testid="cockpit-radio-title">
        {trackTitle}
      </p>
      <p class="text-fg-muted mt-0.5 truncate text-xs">
        {#if requester}
          Requested by {requester}
        {:else if listeners !== null}
          {listeners} {listeners === 1 ? 'listener' : 'listeners'} tuned in
        {:else}
          Tune in from the cockpit or request a track
        {/if}
      </p>
    </div>

    <button
      type="button"
      onclick={() => radioPlayer.setMuted(!radioPlayer.muted)}
      aria-label={radioPlayer.muted ? 'Unmute radio' : 'Mute radio'}
      aria-pressed={radioPlayer.muted}
      class="btn-secondary shrink-0 px-2.5 py-1 text-xs"
    >
      {radioPlayer.muted ? 'Muted' : 'Mute'}
    </button>
  </div>

  {#if radioPlayer.error}
    <p role="status" class="text-danger mt-2 text-xs">{radioPlayer.error}</p>
  {/if}
</section>
