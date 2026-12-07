<script lang="ts">
  import type { EventListResponse } from '$lib/api/types/events';
  import { formatRaceTime } from '$lib/components/events/eventFormat';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import { formatCountdown } from '$lib/format';

  let { events = null }: { events?: EventListResponse | null } = $props();

  const liveEvents = $derived(events?.live.slice(0, 2) ?? []);
  const activeScheduled = $derived(events?.active_scheduled?.slice(0, 2) ?? []);
  const upcomingEvents = $derived(events?.upcoming.slice(0, 2) ?? []);
  const latestPastScheduled = $derived(events?.past_scheduled?.[0] ?? null);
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
      View <a href="/events" class="text-accent hover:text-accent-hover">Events</a> for club events, live
      races, and rankings.
    </p>
  {:else if liveEvents.length === 0 && activeScheduled.length === 0 && upcomingEvents.length === 0 && !latestPastScheduled}
    <p class="text-fg-muted mt-3 text-sm">No live or upcoming events scheduled.</p>
  {:else}
    <div class="mt-3 space-y-3">
      {#if liveEvents.length > 0}
        <div class="space-y-1.5">
          <p class="text-fg-muted text-xs font-medium">In-game races now</p>
          <ul class="space-y-2">
            {#each liveEvents as ev (ev.id)}
              <li
                class="border-ok bg-ok-soft flex items-center justify-between gap-3 border-l-2 px-3 py-2"
              >
                <div class="min-w-0">
                  <a
                    href={`/events/${ev.id}`}
                    class="text-ok block truncate text-sm font-medium hover:underline"
                  >
                    {ev.name}
                  </a>
                  <p class="text-fg-muted truncate text-xs">
                    {ev.track_name ?? 'Custom track'} · {ev.participant_count}
                    {ev.participant_count === 1 ? 'driver' : 'drivers'}
                    {#if ev.scheduled_event_name}
                      · {ev.scheduled_event_name}
                    {:else}
                      · Standalone
                    {/if}
                  </p>
                </div>
                <StatusBadge tone="ok">{ev.state_label}</StatusBadge>
              </li>
            {/each}
          </ul>
        </div>
      {/if}

      {#if activeScheduled.length > 0 || upcomingEvents.length > 0}
        <div class="space-y-1.5">
          <p class="text-fg-muted text-xs font-medium">Club schedule</p>
          <ul class="space-y-2">
            {#each activeScheduled as se (se.id)}
              <li
                class="border-accent bg-panel flex items-center justify-between gap-3 border-l-2 px-3 py-2"
              >
                <div class="min-w-0">
                  <a
                    href={`/events/scheduled/${se.id}`}
                    class="text-fg hover:text-accent block truncate text-sm font-medium hover:underline"
                  >
                    {se.name}
                  </a>
                  <p class="text-fg-muted truncate text-xs">
                    {se.track_name ?? 'Club event'} · {se.run_count}
                    {se.run_count === 1 ? 'run' : 'runs'}
                  </p>
                </div>
                <StatusBadge tone="ok">Active</StatusBadge>
              </li>
            {/each}

            {#each upcomingEvents as ev (ev.id)}
              <li
                class="border-rule-strong bg-panel flex items-center justify-between gap-3 border-l-2 px-3 py-2"
              >
                <div class="min-w-0">
                  <a
                    href={`/events/scheduled/${ev.id}`}
                    class="text-fg hover:text-accent block truncate text-sm font-medium hover:underline"
                  >
                    {ev.name}
                  </a>
                  <p class="text-fg-muted truncate text-xs">
                    {ev.track_name ?? 'Scheduled event'}
                  </p>
                </div>
                <span class="text-accent shrink-0 font-mono text-xs tabular-nums">
                  {formatCountdown(ev.start_time)}
                </span>
              </li>
            {/each}
          </ul>
        </div>
      {/if}

      {#if latestPastScheduled}
        <div class="border-rule border-t pt-2.5">
          <div class="flex items-center justify-between gap-2 text-xs">
            <span class="text-fg-muted">Latest club result</span>
            <a
              href={`/events/scheduled/${latestPastScheduled.id}`}
              class="text-accent hover:text-accent-hover hover:underline"
            >
              Rankings →
            </a>
          </div>
          <div class="mt-1 flex items-baseline justify-between gap-2 text-xs">
            <a
              href={`/events/scheduled/${latestPastScheduled.id}`}
              class="text-fg truncate font-medium hover:underline"
            >
              {latestPastScheduled.name}
            </a>
            {#if latestPastScheduled.winner_name}
              <span class="text-ok shrink-0 font-mono tabular-nums">
                1st {latestPastScheduled.winner_name}
                {#if latestPastScheduled.best_time !== null}
                  · {formatRaceTime(latestPastScheduled.best_time)}
                {/if}
              </span>
            {/if}
          </div>
        </div>
      {/if}
    </div>
  {/if}
</section>
