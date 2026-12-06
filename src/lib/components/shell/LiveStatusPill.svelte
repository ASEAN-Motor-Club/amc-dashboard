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
      ? 'bg-emerald-400'
      : resolvedStatus === 'closed'
        ? 'bg-slate-500'
        : 'animate-pulse bg-amber-400',
  );

  const pillClasses = $derived(
    resolvedStatus === 'connected'
      ? 'border-emerald-800/80 bg-emerald-950/60 text-emerald-200'
      : resolvedStatus === 'closed'
        ? 'border-slate-700 bg-slate-900/80 text-slate-300'
        : 'border-amber-800/80 bg-amber-950/60 text-amber-200',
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
  class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium {pillClasses}"
>
  <button
    type="button"
    data-testid="live-status-btn"
    onclick={handleClick}
    title={resolvedStatus === 'connected'
      ? 'Live updates connected'
      : 'Click to reconnect live updates'}
    class="inline-flex items-center gap-1.5 focus:outline-none"
  >
    <span class="h-2 w-2 shrink-0 rounded-full {dotClasses}" aria-hidden="true"></span>
    <span data-testid="live-status-label">{displayLabel}</span>
  </button>

  {#if rescues > 0}
    <a
      href="/rescue"
      data-testid="live-rescue-badge"
      class="rounded-full bg-rose-500/20 px-1.5 py-0.5 text-[11px] font-semibold text-rose-200 tabular-nums hover:bg-rose-500/30"
    >
      {rescues}
      {rescues === 1 ? 'rescue' : 'rescues'}
    </a>
  {/if}

  {#if events > 0}
    <a
      href="/events"
      data-testid="live-event-badge"
      class="rounded-full bg-sky-500/20 px-1.5 py-0.5 text-[11px] font-semibold text-sky-200 tabular-nums hover:bg-sky-500/30"
    >
      {events}
      {events === 1 ? 'event' : 'events'}
    </a>
  {/if}

  {#if unread > 0}
    <span
      data-testid="live-unread-badge"
      class="rounded-full bg-amber-500/25 px-1.5 py-0.5 text-[11px] font-semibold text-amber-100 tabular-nums"
      aria-label={`${unread} unread notifications`}
    >
      +{unread}
    </span>
  {/if}
</div>
