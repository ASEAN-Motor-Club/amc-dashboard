<script lang="ts">
  import type { EventListResponse } from '$lib/api/types/events';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import { formatCountdown } from '$lib/format';

  let { events = null }: { events?: EventListResponse | null } = $props();

  const liveEvents = $derived(events?.live.slice(0, 2) ?? []);
  const upcomingEvents = $derived(events?.upcoming.slice(0, 2) ?? []);
</script>

<section class="card" aria-label="Active events" data-testid="cockpit-events-card">
  <div class="flex items-center justify-between gap-2">
    <div class="flex items-center gap-2">
      <h2 class="card-title">Events</h2>
      {#if liveEvents.length > 0}
        <StatusBadge tone="ok">{liveEvents.length} live</StatusBadge>
      {/if}
    </div>
    <a href="/events" class="text-sm text-sky-300 hover:text-sky-200">All events</a>
  </div>

  {#if !events}
    <p class="mt-3 text-sm text-slate-400">
      View <a href="/events" class="text-sky-300 hover:text-sky-200">Events</a> for live races and upcoming
      schedules.
    </p>
  {:else if liveEvents.length === 0 && upcomingEvents.length === 0}
    <p class="mt-3 text-sm text-slate-400">No live or upcoming events scheduled.</p>
  {:else}
    <ul class="mt-3 space-y-2.5">
      {#each liveEvents as ev (ev.id)}
        <li
          class="flex items-center justify-between gap-3 rounded-lg border border-emerald-900/60 bg-emerald-950/20 px-3 py-2"
        >
          <div class="min-w-0">
            <a
              href="/events/{ev.id}"
              class="block truncate text-sm font-medium text-emerald-200 hover:underline"
            >
              {ev.name}
            </a>
            <p class="truncate text-xs text-slate-400">
              {ev.track_name ?? 'Custom track'} · {ev.participant_count}
              {ev.participant_count === 1 ? 'driver' : 'drivers'}
            </p>
          </div>
          <StatusBadge tone="ok">{ev.state_label}</StatusBadge>
        </li>
      {/each}

      {#each upcomingEvents as ev (ev.id)}
        <li
          class="flex items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950/50 px-3 py-2"
        >
          <div class="min-w-0">
            <p class="truncate text-sm font-medium text-slate-200">{ev.name}</p>
            <p class="truncate text-xs text-slate-400">
              {ev.track_name ?? 'Scheduled event'}
            </p>
          </div>
          <span class="shrink-0 text-xs text-sky-300">{formatCountdown(ev.start_time)}</span>
        </li>
      {/each}
    </ul>
  {/if}
</section>
