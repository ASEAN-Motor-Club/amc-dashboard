<script lang="ts">
  import { radioPlayer } from '$lib/stores/radioPlayer.svelte';

  let { compact = false }: { compact?: boolean } = $props();

  let expanded = $state(false);

  const label = $derived(
    radioPlayer.connecting
      ? 'Connecting…'
      : radioPlayer.songTitle
        ? radioPlayer.songTitle
        : 'AMC Radio',
  );

  const isActive = $derived(radioPlayer.playing || radioPlayer.connecting || expanded);

  async function handleToggle(): Promise<void> {
    expanded = true;
    await radioPlayer.toggle();
  }
</script>

<div
  class="inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900/80 px-2.5 py-1 text-xs text-slate-200"
  data-testid="radio-mini-player"
>
  <button
    type="button"
    onclick={handleToggle}
    aria-label={radioPlayer.playing || radioPlayer.connecting
      ? 'Pause AMC Radio'
      : 'Play AMC Radio'}
    aria-pressed={radioPlayer.playing}
    class="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-500/20 text-sky-300 transition hover:bg-sky-500/30"
  >
    {#if radioPlayer.connecting}
      <span class="h-2 w-2 animate-pulse rounded-full bg-sky-400" aria-hidden="true"></span>
    {:else if radioPlayer.playing}
      <svg class="h-3.5 w-3.5" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        <rect x="3" y="2.5" width="3.5" height="11" rx="0.75" />
        <rect x="9.5" y="2.5" width="3.5" height="11" rx="0.75" />
      </svg>
    {:else}
      <svg class="h-3.5 w-3.5" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        <path
          d="M4.25 2.75a.75.75 0 0 1 1.13-.65l8.25 5.25a.75.75 0 0 1 0 1.3l-8.25 5.25a.75.75 0 0 1-1.13-.65V2.75Z"
        />
      </svg>
    {/if}
  </button>

  <a
    href="/radio"
    class="max-w-[10rem] truncate font-medium text-slate-200 hover:text-sky-300"
    title={label}
  >
    {label}
  </a>

  {#if isActive && !compact}
    <button
      type="button"
      onclick={() => radioPlayer.setMuted(!radioPlayer.muted)}
      aria-label={radioPlayer.muted ? 'Unmute radio' : 'Mute radio'}
      aria-pressed={radioPlayer.muted}
      class="rounded px-1.5 py-0.5 text-[11px] text-slate-400 hover:bg-slate-800 hover:text-slate-200"
    >
      {radioPlayer.muted ? 'Muted' : 'Mute'}
    </button>
  {/if}

  {#if radioPlayer.error}
    <span class="sr-only" role="status">{radioPlayer.error}</span>
  {/if}
</div>
