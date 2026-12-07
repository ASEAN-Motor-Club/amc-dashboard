<script lang="ts">
  import { onMount } from 'svelte';
  import type {
    EventListResponse,
    ScheduledEventSummary,
    UpcomingEventSummary,
  } from '$lib/api/types/events';
  import {
    formatLocalDateTime,
    formatRaceTime,
    formatRelativeCountdown,
  } from '$lib/components/events/eventFormat';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';

  type FeaturedClubEvent = (UpcomingEventSummary | ScheduledEventSummary) & {
    status?: 'upcoming' | 'active' | 'completed';
    run_count?: number;
    live_run_count?: number;
    participant_count?: number;
    winner_name?: string | null;
    best_time?: number | null;
  };

  let {
    events = null,
    compact = false,
  }: {
    events?: EventListResponse | null;
    compact?: boolean;
  } = $props();

  let clockMs = $state(Date.now());

  onMount(() => {
    const timer = setInterval(() => {
      clockMs = Date.now();
    }, 30_000);
    return () => clearInterval(timer);
  });

  const activeScheduled = $derived<ScheduledEventSummary[]>(events?.active_scheduled ?? []);
  const upcomingScheduled = $derived<UpcomingEventSummary[]>(events?.upcoming ?? []);
  const featured = $derived<FeaturedClubEvent | null>(
    activeScheduled[0] ?? upcomingScheduled[0] ?? null,
  );
  const isFeaturedActive = $derived(activeScheduled.length > 0);
  const liveRunsCount = $derived(events?.live.length ?? 0);
</script>

{#if featured}
  <section
    aria-label="Featured club event"
    data-testid="upcoming-event-spotlight"
    class="bg-panel border-l-2 {isFeaturedActive ? 'border-ok' : 'border-accent'} {compact
      ? 'p-4'
      : 'p-5'}"
  >
    <div class="flex flex-wrap items-start justify-between gap-4">
      <div class="min-w-0 flex-1 space-y-2">
        <div class="flex flex-wrap items-center gap-2">
          <StatusBadge
            tone={isFeaturedActive ? 'ok' : 'info'}
            label={isFeaturedActive ? 'Club Event Active Now' : 'Next Club Event'}
            testid="spotlight-status-badge"
          />
          {#if featured.championship}
            <StatusBadge tone="neutral" label={featured.championship.name} />
          {/if}
          {#if featured.tt_class}
            <StatusBadge
              tone="warn"
              label={`${featured.tt_class.name} · ${featured.tt_class.max_hp} HP`}
            />
          {/if}
          {#if featured.time_trial}
            <StatusBadge tone="neutral" label="Time Trial" />
          {/if}
        </div>

        <div>
          <a
            href={`/events/scheduled/${featured.id}`}
            data-testid="spotlight-event-link"
            class="font-display text-fg hover:text-accent text-lg font-semibold tracking-tight hover:underline sm:text-xl"
          >
            {featured.name}
          </a>
          <p class="text-fg-muted mt-0.5 text-xs sm:text-sm">
            {featured.track_name ?? 'Track TBA'}
            {#if featured.num_laps > 0}
              · <span class="font-mono tabular-nums">{featured.num_laps}</span>
              {featured.num_laps === 1 ? 'lap' : 'laps'}
            {/if}
            {#if featured.allowed_vehicle_types && featured.allowed_vehicle_types.length > 0}
              · {featured.allowed_vehicle_types.join(', ')}
            {/if}
            {#if featured.run_count && featured.run_count > 0}
              · <span class="font-mono tabular-nums">{featured.run_count}</span>
              {featured.run_count === 1 ? 'run' : 'runs'}
            {/if}
          </p>
        </div>

        {#if featured.description && !compact}
          <p class="text-fg-secondary line-clamp-2 text-sm">{featured.description}</p>
        {/if}

        {#if featured.winner_name && featured.best_time !== null && featured.best_time !== undefined}
          <p class="text-fg-muted text-xs">
            Current pace: <span class="text-fg font-medium">{featured.winner_name}</span>
            <span class="text-accent font-mono tabular-nums">
              ({formatRaceTime(featured.best_time)})
            </span>
          </p>
        {/if}
      </div>

      <div class="flex shrink-0 flex-col items-start gap-2 sm:items-end sm:text-right">
        <div>
          <p
            data-testid="spotlight-countdown"
            class="font-mono text-sm font-semibold tabular-nums {isFeaturedActive
              ? 'text-ok'
              : 'text-accent'}"
          >
            {isFeaturedActive
              ? featured.end_time
                ? `Window closes ${formatLocalDateTime(featured.end_time)}`
                : 'Event window open'
              : formatRelativeCountdown(featured.start_time, clockMs)}
          </p>
          <p class="text-fg-muted font-mono text-xs tabular-nums">
            <time datetime={featured.start_time}>{formatLocalDateTime(featured.start_time)}</time>
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          {#if liveRunsCount > 0}
            <a
              href="/events?tab=live"
              data-testid="spotlight-live-link"
              class="border-ok bg-ok-soft text-ok hover:bg-hover inline-flex items-center rounded-[2px] border-l-2 px-2.5 py-1.5 font-mono text-xs font-medium tabular-nums transition"
            >
              {liveRunsCount}
              {liveRunsCount === 1 ? 'live race' : 'live races'}
            </a>
          {/if}
          {#if featured.discord_url}
            <a
              href={featured.discord_url}
              target="_blank"
              rel="noopener noreferrer"
              class="btn-secondary text-xs"
            >
              Discord Event
            </a>
          {/if}
          <a
            href={`/events/scheduled/${featured.id}`}
            data-testid="spotlight-details-btn"
            class="btn-primary text-xs"
          >
            Event Details
          </a>
        </div>
      </div>
    </div>
  </section>
{/if}
