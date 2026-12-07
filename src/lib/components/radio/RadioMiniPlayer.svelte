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
  class="bg-panel text-fg inline-flex items-center gap-2 rounded-[2px] px-2.5 py-1 text-xs"
  data-testid="radio-mini-player"
>
  <button
    type="button"
    onclick={handleToggle}
    aria-label={radioPlayer.playing || radioPlayer.connecting
      ? 'Pause AMC Radio'
      : 'Play AMC Radio'}
    aria-pressed={radioPlayer.playing}
    class="bg-accent-soft text-accent inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] transition hover:opacity-85"
  >
    {#if radioPlayer.connecting}
      <span class="bg-accent h-2 w-2 animate-pulse rounded-full" aria-hidden="true"></span>
    {:else if radioPlayer.playing}
      <svg class="h-3 w-3" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        <rect x="3" y="2.5" width="3.5" height="11" />
        <rect x="9.5" y="2.5" width="3.5" height="11" />
      </svg>
    {:else}
      <svg class="h-3 w-3" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        <path d="M4 2.5 13 8l-9 5.5V2.5Z" />
      </svg>
    {/if}
  </button>

  <a
    href="/radio"
    class="text-fg hover:text-accent max-w-[10rem] truncate font-medium"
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
      class="text-fg-muted hover:bg-hover hover:text-fg px-1.5 py-0.5 text-[11px]"
    >
      {radioPlayer.muted ? 'Muted' : 'Mute'}
    </button>
  {/if}

  {#if radioPlayer.error}
    <span class="sr-only" role="status">{radioPlayer.error}</span>
  {/if}
</div>
