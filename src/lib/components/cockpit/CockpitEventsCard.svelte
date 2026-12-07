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
    <a href="/events" class="text-accent hover:text-accent-hover text-sm">All events</a>
  </div>

  {#if !events}
    <p class="text-fg-muted mt-3 text-sm">
      View <a href="/events" class="text-accent hover:text-accent-hover">Events</a> for live races and
      upcoming schedules.
    </p>
  {:else if liveEvents.length === 0 && upcomingEvents.length === 0}
    <p class="text-fg-muted mt-3 text-sm">No live or upcoming events scheduled.</p>
  {:else}
    <ul class="mt-3 space-y-2">
      {#each liveEvents as ev (ev.id)}
        <li
          class="border-ok bg-ok-soft flex items-center justify-between gap-3 border-l-2 px-3 py-2"
        >
          <div class="min-w-0">
            <a
              href="/events/{ev.id}"
              class="text-ok block truncate text-sm font-medium hover:underline"
            >
              {ev.name}
            </a>
            <p class="text-fg-muted truncate text-xs">
              {ev.track_name ?? 'Custom track'} · {ev.participant_count}
              {ev.participant_count === 1 ? 'driver' : 'drivers'}
            </p>
          </div>
          <StatusBadge tone="ok">{ev.state_label}</StatusBadge>
        </li>
      {/each}

      {#each upcomingEvents as ev (ev.id)}
        <li
          class="border-rule-strong bg-panel flex items-center justify-between gap-3 border-l-2 px-3 py-2"
        >
          <div class="min-w-0">
            <p class="text-fg truncate text-sm font-medium">{ev.name}</p>
            <p class="text-fg-muted truncate text-xs">
              {ev.track_name ?? 'Scheduled event'}
            </p>
          </div>
          <span class="text-accent shrink-0 font-mono text-xs">
            {formatCountdown(ev.start_time)}
          </span>
        </li>
      {/each}
    </ul>
  {/if}
</section>
