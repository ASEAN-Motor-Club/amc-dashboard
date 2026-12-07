<script lang="ts">
  import { onMount } from 'svelte';
  import CharacterScope from '$lib/components/CharacterScope.svelte';
  import FetchError from '$lib/components/FetchError.svelte';
  import EventPodium from '$lib/components/events/EventPodium.svelte';
  import EventResultsTable from '$lib/components/events/EventResultsTable.svelte';
  import {
    eventStateBadgeTone,
    formatLocalDateTime,
    formatRaceTime,
    formatRelativeCountdown,
    legalityBadgeTone,
    legalityLabel,
    scheduledStatusBadgeTone,
    scheduledStatusLabel,
  } from '$lib/components/events/eventFormat';
  import Card from '$lib/components/ui/Card.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  let clockMs = $state(Date.now());

  onMount(() => {
    const timer = setInterval(() => {
      clockMs = Date.now();
    }, 30_000);
    return () => clearInterval(timer);
  });

  const detail = $derived(data.detail?.state === 'ok' ? data.detail.data : null);
  const hasPoints = $derived(
    Boolean(
      detail?.rankings.some(
        (row) => row.points !== null && row.points !== undefined && row.points > 0,
      ),
    ),
  );
</script>

<svelte:head>
  <title>{detail ? `${detail.name} · ` : ''}Club Event · AMC Player Dashboard</title>
</svelte:head>

<section class="mx-auto max-w-5xl space-y-6">
  <div class="flex flex-wrap items-center justify-between gap-2">
    <a href="/events" class="text-accent text-sm font-medium hover:underline">← Back to Events</a>
    <CharacterScope
      characterGuid={data.selectedCharacter?.guid ?? null}
      characterName={data.selectedCharacter?.name ?? null}
    />
  </div>

  {#if data.invalidId || (data.detail?.state === 'error' && data.detail.status === 404)}
    <PageHeader
      title="Club event not found"
      description="This scheduled event ID does not exist."
    />
    <EmptyState
      testid="scheduled-event-not-found"
      message="No matching club event was found. It may have been removed or never existed."
    />
  {:else if data.detail && data.detail.state !== 'ok'}
    <PageHeader
      title="Club event"
      description="Event schedule, aggregate rankings, and linked runs."
    />
    <FetchError
      state={data.detail.state === 'error' ? 'error' : data.detail.state}
      resource="club event"
      status={data.detail.state === 'error' ? data.detail.status : undefined}
    />
  {:else if detail}
    <Card testid="scheduled-event-header-card">
      <div class="space-y-4">
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div class="space-y-2">
            <h1 class="font-display text-fg text-2xl font-semibold">{detail.name}</h1>
            <div class="flex flex-wrap items-center gap-1.5">
              <StatusBadge
                tone={scheduledStatusBadgeTone(detail.status)}
                label={scheduledStatusLabel(detail.status)}
                testid="scheduled-event-status-badge"
              />
              {#if detail.championship}
                <StatusBadge tone="info" label={detail.championship.name} />
              {/if}
              {#if detail.tt_class}
                <StatusBadge
                  tone="warn"
                  label={`${detail.tt_class.name} · ${detail.tt_class.max_hp} HP`}
                />
              {/if}
              {#if detail.time_trial}
                <StatusBadge tone="neutral" label="Time Trial" />
              {/if}
            </div>
          </div>

          <div class="flex shrink-0 flex-col items-start gap-2 sm:items-end sm:text-right">
            {#if detail.status === 'upcoming' && detail.start_time}
              <p class="text-accent font-mono text-sm font-semibold tabular-nums">
                {formatRelativeCountdown(detail.start_time, clockMs)}
              </p>
            {/if}
            {#if detail.discord_url}
              <a
                href={detail.discord_url}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="scheduled-event-discord-link"
                class="btn-secondary text-xs"
              >
                Discord Event
              </a>
            {/if}
          </div>
        </div>

        {#if detail.description}
          <p class="text-fg-secondary text-sm leading-relaxed">{detail.description}</p>
        {/if}

        <dl class="border-rule grid gap-3 border-t pt-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt class="text-fg-muted">Track</dt>
            <dd class="text-fg mt-0.5 font-medium">
              {detail.race_setup?.track_name ?? 'Track TBA'}
            </dd>
          </div>
          <div>
            <dt class="text-fg-muted">Window</dt>
            <dd class="text-fg mt-0.5 font-mono font-medium tabular-nums">
              {formatLocalDateTime(detail.start_time)}
              {#if detail.end_time}
                – {formatLocalDateTime(detail.end_time)}
              {/if}
            </dd>
          </div>
          <div>
            <dt class="text-fg-muted">Runs recorded</dt>
            <dd class="text-fg mt-0.5 font-mono font-medium tabular-nums">
              {detail.run_count}
              {detail.run_count === 1 ? 'run' : 'runs'}
              {#if detail.live_run_count > 0}
                ({detail.live_run_count} live)
              {/if}
            </dd>
          </div>
          <div>
            <dt class="text-fg-muted">Participants</dt>
            <dd class="text-fg mt-0.5 font-mono font-medium tabular-nums">
              {detail.participant_count}
              {detail.participant_count === 1 ? 'driver' : 'drivers'}
            </dd>
          </div>
        </dl>

        {#if detail.race_setup}
          {@const setup = detail.race_setup}
          <div class="border-rule text-fg-secondary flex flex-wrap gap-4 border-t pt-3 text-xs">
            {#if setup.num_laps > 0}
              <span>
                <span class="text-fg-muted">Laps:</span>
                <strong class="text-fg font-mono tabular-nums">{setup.num_laps}</strong>
              </span>
            {/if}
            {#if setup.max_hp}
              <span>
                <span class="text-fg-muted">Max power:</span>
                <strong class="text-fg font-mono tabular-nums">{setup.max_hp} HP</strong>
              </span>
            {/if}
            {#if detail.allowed_vehicle_types.length > 0}
              <span>
                <span class="text-fg-muted">Allowed types:</span>
                {detail.allowed_vehicle_types.join(', ')}
              </span>
            {:else if setup.allowed_vehicle_types.length > 0}
              <span>
                <span class="text-fg-muted">Allowed types:</span>
                {setup.allowed_vehicle_types.join(', ')}
              </span>
            {/if}
            {#if setup.vehicles.length > 0}
              <span>
                <span class="text-fg-muted">Vehicles:</span>
                {setup.vehicles.join(', ')}
              </span>
            {/if}
            {#if setup.engines.length > 0}
              <span>
                <span class="text-fg-muted">Engines:</span>
                {setup.engines.join(', ')}
              </span>
            {/if}
            {#if Object.keys(setup.level_rules).length > 0}
              <span>
                <span class="text-fg-muted">Level rules:</span>
                {Object.entries(setup.level_rules)
                  .map(([k, v]) => `${k} ${v}`)
                  .join(' · ')}
              </span>
            {/if}
          </div>
        {/if}
      </div>
    </Card>

    <section class="space-y-4" aria-label="Overall event rankings">
      <div class="flex flex-wrap items-baseline justify-between gap-2">
        <h2 class="font-display text-fg text-lg font-semibold">Overall Event Rankings</h2>
        <p class="text-fg-muted text-xs">
          {detail.time_trial
            ? 'Ranked by each driver’s best clean run across the event window.'
            : hasPoints
              ? 'Ranked by total championship points earned across linked heats.'
              : 'Ranked by best clean result across linked heats.'}
        </p>
      </div>

      <EventPodium results={detail.rankings} fastestLap={detail.fastest_lap} />

      <EventResultsTable
        results={detail.rankings}
        eventState={detail.status === 'completed' ? 3 : 2}
        showAttempts={true}
        showPoints={hasPoints}
        showRunLink={true}
        emptyMessage={detail.status === 'upcoming'
          ? 'Rankings will appear once this event starts and runs are recorded.'
          : 'No race runs recorded for this club event yet.'}
      />
    </section>

    <section class="space-y-3" aria-label="Associated in-game runs">
      <div class="flex flex-wrap items-baseline justify-between gap-2">
        <h2 class="font-display text-fg text-lg font-semibold">
          Associated Race Runs ({detail.runs.length})
        </h2>
        <p class="text-fg-muted text-xs">Individual in-game races linked to this club event.</p>
      </div>

      {#if detail.runs.length === 0}
        <EmptyState
          testid="scheduled-event-runs-empty"
          message="No individual in-game race runs have been linked to this club event yet."
        />
      {:else}
        <div class="space-y-3" data-testid="scheduled-event-runs-list">
          {#each detail.runs as run (run.id)}
            <Card testid={`scheduled-run-card-${run.id}`}>
              <div class="flex flex-wrap items-start justify-between gap-4">
                <div class="space-y-1.5">
                  <div class="flex flex-wrap items-center gap-2">
                    <a
                      href={`/events/${run.id}`}
                      class="font-display text-fg hover:text-accent text-base font-semibold hover:underline"
                    >
                      {run.name}
                    </a>
                    <StatusBadge tone={eventStateBadgeTone(run.state)} label={run.state_label} />
                    <StatusBadge
                      tone={legalityBadgeTone(run.race_legality)}
                      label={legalityLabel(run.race_legality)}
                    />
                  </div>
                  <p class="text-fg-muted text-xs">
                    {run.track_name ?? 'Custom route'}
                    {#if run.num_laps > 0}
                      · <span class="font-mono tabular-nums">{run.num_laps}</span>
                      {run.num_laps === 1 ? 'lap' : 'laps'}
                    {/if}
                    · <span class="font-mono tabular-nums">{run.participant_count}</span>
                    {run.participant_count === 1 ? 'racer' : 'racers'}
                    ·
                    <time class="font-mono tabular-nums" datetime={run.start_time}>
                      {formatLocalDateTime(run.start_time)}
                    </time>
                  </p>
                  {#if run.podium.length > 0}
                    <div class="flex flex-wrap gap-2 pt-1 text-xs">
                      {#each run.podium as entry (entry.position)}
                        <span class="badge gap-1.5">
                          <span class="text-fg-muted font-mono font-semibold tabular-nums">
                            #{entry.position}
                          </span>
                          <span class="text-fg">{entry.character_name}</span>
                          {#if entry.net_time !== null}
                            <span class="text-fg-muted font-mono tabular-nums">
                              {formatRaceTime(entry.net_time)}
                            </span>
                          {/if}
                        </span>
                      {/each}
                    </div>
                  {/if}
                </div>

                <div class="shrink-0 space-y-1 text-right">
                  {#if run.winner_name}
                    <p class="text-fg-muted text-xs">
                      Winner: <span class="text-ok font-semibold">{run.winner_name}</span>
                    </p>
                  {/if}
                  {#if run.best_time !== null}
                    <p class="text-fg-secondary font-mono text-xs tabular-nums">
                      Time: {formatRaceTime(run.best_time)}
                    </p>
                  {/if}
                  <a href={`/events/${run.id}`} class="btn-secondary text-xs"> View Run </a>
                </div>
              </div>
            </Card>
          {/each}
        </div>
      {/if}
    </section>
  {/if}
</section>
