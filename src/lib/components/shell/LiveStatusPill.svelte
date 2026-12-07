<script lang="ts">
  import { liveStream, type LiveStreamState } from '$lib/stores/liveStream.svelte';

  let {
    status = undefined,
    activeRescueCount = undefined,
    activeEventCount = undefined,
    unreadCount = undefined,
    onReconnect = undefined,
  }: {
    status?: LiveStreamState;
    activeRescueCount?: number;
    activeEventCount?: number;
    unreadCount?: number;
    onReconnect?: () => void;
  } = $props();

  const resolvedStatus = $derived<LiveStreamState>(status ?? liveStream.status);
  const rescues = $derived<number>(activeRescueCount ?? liveStream.activeRescueCount);
  const events = $derived<number>(activeEventCount ?? liveStream.activeEventCount);
  const unread = $derived<number>(unreadCount ?? liveStream.unreadCount);

  const displayLabel = $derived(
    resolvedStatus === 'connected'
      ? 'Live'
      : resolvedStatus === 'closed'
        ? 'Offline'
        : 'Reconnecting',
  );

  const dotClasses = $derived(
    resolvedStatus === 'connected'
      ? 'bg-ok'
      : resolvedStatus === 'closed'
        ? 'bg-fg-muted'
        : 'animate-pulse bg-warn',
  );

  const toneClasses = $derived(
    resolvedStatus === 'connected'
      ? 'text-ok'
      : resolvedStatus === 'closed'
        ? 'text-fg-muted'
        : 'text-warn',
  );

  function handleClick(): void {
    if (resolvedStatus !== 'connected') {
      if (onReconnect) {
        onReconnect();
      } else {
        liveStream.reconnect();
      }
    } else {
      liveStream.markNotificationsRead();
    }
  }
</script>

<div
  data-testid="live-status-pill"
  class="bg-panel inline-flex items-center gap-2 rounded-[2px] px-2.5 py-1 text-xs font-medium"
>
  <button
    type="button"
    data-testid="live-status-btn"
    onclick={handleClick}
    title={resolvedStatus === 'connected'
      ? 'Live updates connected'
      : 'Click to reconnect live updates'}
    class="inline-flex items-center gap-1.5 focus:outline-none {toneClasses}"
  >
    <span class="h-2 w-2 shrink-0 rounded-full {dotClasses}" aria-hidden="true"></span>
    <span data-testid="live-status-label">{displayLabel}</span>
  </button>

  {#if rescues > 0}
    <a
      href="/rescue"
      data-testid="live-rescue-badge"
      class="bg-danger-soft text-danger px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums hover:opacity-80"
    >
      {rescues}
      {rescues === 1 ? 'rescue' : 'rescues'}
    </a>
  {/if}

  {#if events > 0}
    <a
      href="/events"
      data-testid="live-event-badge"
      class="bg-info-soft text-info px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums hover:opacity-80"
    >
      {events}
      {events === 1 ? 'event' : 'events'}
    </a>
  {/if}

  {#if unread > 0}
    <span
      data-testid="live-unread-badge"
      class="bg-warn-soft text-warn px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums"
      aria-label={`${unread} unread notifications`}
    >
      +{unread}
    </span>
  {/if}
</div>
