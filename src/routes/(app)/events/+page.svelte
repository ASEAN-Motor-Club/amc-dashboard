<script lang="ts">
  import { deserialize } from '$app/forms';
  import { goto } from '$app/navigation';
  import { onMount } from 'svelte';
  import type {
    ChampionshipPersonalStanding,
    ChampionshipTeamStanding,
    EventsTabId,
  } from '$lib/api/types/events';
  import CharacterScope from '$lib/components/CharacterScope.svelte';
  import UpcomingEventSpotlight from '$lib/components/cockpit/UpcomingEventSpotlight.svelte';
  import FetchError from '$lib/components/FetchError.svelte';
  import ChampionshipStandingsPanel from '$lib/components/events/ChampionshipStandingsPanel.svelte';
  import EventStatusBadges from '$lib/components/events/EventStatusBadges.svelte';
  import {
    formatLocalDateTime,
    formatRaceTime,
    formatRelativeCountdown,
    legalityBadgeTone,
    legalityLabel,
    parseEventsTab,
    repairErrorMessage,
    scheduledStatusBadgeTone,
    scheduledStatusLabel,
  } from '$lib/components/events/eventFormat';
  import Card from '$lib/components/ui/Card.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import Tabs, { type TabItem } from '$lib/components/ui/Tabs.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  let activeTab = $derived<EventsTabId>(parseEventsTab(data.tab));
  let pastFilter = $state<'all' | 'club' | 'standalone'>('all');
  let clockMs = $state(Date.now());

  let repairBusyId = $state<number | null>(null);
  let repairFeedback = $state<{
    eventId: number;
    ok: boolean;
    message: string;
  } | null>(null);

  let selectedChampId = $derived<number | null>(data.selectedChampionshipId);
  let personalStandings = $derived<ChampionshipPersonalStanding[]>(data.personalStandings);
  let teamStandings = $derived<ChampionshipTeamStanding[]>(data.teamStandings);
  let standingsLoading = $state(false);
  let standingsError = $state<string | null>(null);

  onMount(() => {
    const timer = setInterval(() => {
      clockMs = Date.now();
    }, 30_000);
    return () => clearInterval(timer);
  });

  const liveCount = $derived(data.events.state === 'ok' ? data.events.data.live.length : 0);
  const upcomingScheduled = $derived(data.events.state === 'ok' ? data.events.data.upcoming : []);
  const activeScheduled = $derived(
    data.events.state === 'ok' ? (data.events.data.active_scheduled ?? []) : [],
  );
  const pastScheduled = $derived(
    data.events.state === 'ok' ? (data.events.data.past_scheduled ?? []) : [],
  );
  const clubCount = $derived(
    activeScheduled.length + upcomingScheduled.length + pastScheduled.length,
  );
  const pastRuns = $derived(data.events.state === 'ok' ? data.events.data.past : []);
  const filteredPastRuns = $derived(
    pastFilter === 'club'
      ? pastRuns.filter((run) => run.scheduled_event_id !== null)
      : pastFilter === 'standalone'
        ? pastRuns.filter((run) => run.scheduled_event_id === null)
        : pastRuns,
  );
  const pastCount = $derived(pastRuns.length);
  const champCount = $derived(data.championships.length);

  const tabs: TabItem[] = $derived([
    { id: 'club', label: `Club Events (${clubCount})` },
    { id: 'live', label: `Live Races (${liveCount})` },
    { id: 'past', label: `Race History (${pastCount})` },
    { id: 'championships', label: `Championships (${champCount})` },
  ]);

  function handleTabChange(id: string): void {
    const nextTab = parseEventsTab(id);
    activeTab = nextTab;
    void goto(`?tab=${nextTab}`, { replaceState: true, keepFocus: true, noScroll: true });
    if (nextTab === 'championships' && selectedChampId !== null && personalStandings.length === 0) {
      void selectChampionship(selectedChampId);
    }
  }

  async function requestInEventRepair(eventId: number): Promise<void> {
    if (repairBusyId !== null) return;
    repairBusyId = eventId;
    repairFeedback = null;
    try {
      const response = await fetch('?/repair', {
        method: 'POST',
        headers: {
          'content-type': 'application/x-www-form-urlencoded',
          'x-sveltekit-action': 'true',
        },
        body: new URLSearchParams({ event_id: String(eventId) }).toString(),
      });
      const result = deserialize<
        { status?: string; eventId?: number },
        { code?: string; eventId?: number }
      >(await response.text());
      if (result.type === 'success') {
        repairFeedback = {
          eventId,
          ok: true,
          message: 'Vehicle repair requested in game.',
        };
      } else if (result.type === 'failure') {
        repairFeedback = {
          eventId,
          ok: false,
          message: repairErrorMessage(result.data?.code),
        };
      } else {
        repairFeedback = {
          eventId,
          ok: false,
          message: 'Could not request vehicle repair right now.',
        };
      }
    } catch {
      repairFeedback = {
        eventId,
        ok: false,
        message: 'Network error while requesting repair.',
      };
    } finally {
      repairBusyId = null;
    }
  }

  async function selectChampionship(championshipId: number): Promise<void> {
    selectedChampId = championshipId;
    standingsLoading = true;
    standingsError = null;
    try {
      const response = await fetch('?/championshipStandings', {
        method: 'POST',
        headers: {
          'content-type': 'application/x-www-form-urlencoded',
          'x-sveltekit-action': 'true',
        },
        body: new URLSearchParams({ championship_id: String(championshipId) }).toString(),
      });
      const result = deserialize<
        {
          championshipId: number;
          personalStandings: ChampionshipPersonalStanding[];
          teamStandings: ChampionshipTeamStanding[];
        },
        { code?: string }
      >(await response.text());
      if (result.type === 'success' && result.data) {
        personalStandings = result.data.personalStandings ?? [];
        teamStandings = result.data.teamStandings ?? [];
      } else {
        standingsError = 'Could not load championship standings.';
      }
    } catch {
      standingsError = 'Network error loading championship standings.';
    } finally {
      standingsLoading = false;
    }
  }
</script>

<svelte:head><title>Events · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-5xl space-y-6">
  <div>
    <PageHeader
      title="Events"
      description="Scheduled club events, live in-game races, aggregate event rankings, and championship standings."
    />
    <CharacterScope
      characterGuid={data.selectedCharacter?.guid ?? null}
      characterName={data.selectedCharacter?.name ?? null}
    />
  </div>

  {#if data.events.state !== 'ok'}
    <FetchError
      state={data.events.state === 'error' ? 'error' : data.events.state}
      resource="events"
      status={data.events.state === 'error' ? data.events.status : undefined}
    />
  {:else}
    <UpcomingEventSpotlight events={data.events.data} />

    {#if liveCount > 0 && activeTab !== 'live'}
      <div
        data-testid="events-live-banner"
        class="border-ok bg-ok-soft flex flex-wrap items-center justify-between gap-3 border-l-2 px-4 py-2.5"
      >
        <p class="text-ok text-sm font-medium">
          <span class="font-mono font-semibold tabular-nums">{liveCount}</span>
          in-game {liveCount === 1 ? 'race is' : 'races are'} active right now.
        </p>
        <button type="button" onclick={() => handleTabChange('live')} class="btn-secondary text-xs">
          View Live Races
        </button>
      </div>
    {/if}

    <Tabs {tabs} bind:activeTab label="Event sections" onChange={handleTabChange} />

    {#if activeTab === 'club'}
      {#if clubCount === 0}
        <EmptyState testid="events-upcoming-empty" message="No upcoming or past club events yet." />
      {:else}
        <div class="space-y-8" data-testid="events-club-tab">
          {#if activeScheduled.length > 0}
            <section class="space-y-3" aria-label="Active club events">
              <h2 class="font-display text-fg text-lg font-semibold">Active Club Events</h2>
              <div class="space-y-3" data-testid="events-active-scheduled-list">
                {#each activeScheduled as se (se.id)}
                  <Card testid={`active-scheduled-card-${se.id}`}>
                    <div class="flex flex-wrap items-start justify-between gap-4">
                      <div class="space-y-1.5">
                        <div class="flex flex-wrap items-center gap-2">
                          <a
                            href={`/events/scheduled/${se.id}`}
                            class="font-display text-fg hover:text-accent text-base font-semibold hover:underline"
                          >
                            {se.name}
                          </a>
                          <StatusBadge
                            tone={scheduledStatusBadgeTone(se.status)}
                            label={scheduledStatusLabel(se.status)}
                          />
                          {#if se.championship}
                            <StatusBadge tone="info" label={se.championship.name} />
                          {/if}
                          {#if se.tt_class}
                            <StatusBadge
                              tone="warn"
                              label={`${se.tt_class.name} · ${se.tt_class.max_hp} HP`}
                            />
                          {/if}
                          {#if se.time_trial}
                            <StatusBadge tone="neutral" label="Time Trial" />
                          {/if}
                        </div>
                        <p class="text-fg-muted text-xs">
                          {se.track_name ?? 'Track TBA'}
                          {#if se.num_laps > 0}
                            · <span class="font-mono tabular-nums">{se.num_laps}</span>
                            {se.num_laps === 1 ? 'lap' : 'laps'}
                          {/if}
                          · <span class="font-mono tabular-nums">{se.run_count}</span>
                          {se.run_count === 1 ? 'run' : 'runs'}
                          · <span class="font-mono tabular-nums">{se.participant_count}</span>
                          {se.participant_count === 1 ? 'racer' : 'racers'}
                        </p>
                        {#if se.description}
                          <p class="text-fg-secondary text-sm">{se.description}</p>
                        {/if}
                        {#if se.podium.length > 0}
                          <div class="flex flex-wrap gap-2 pt-1 text-xs">
                            {#each se.podium as entry (entry.position)}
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

                      <div class="flex shrink-0 flex-col items-end gap-2 text-right">
                        {#if se.discord_url}
                          <a
                            href={se.discord_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            class="btn-secondary text-xs"
                          >
                            Discord Event
                          </a>
                        {/if}
                        <a href={`/events/scheduled/${se.id}`} class="btn-primary text-xs">
                          Live Rankings &amp; Runs
                        </a>
                      </div>
                    </div>
                  </Card>
                {/each}
              </div>
            </section>
          {/if}

          <section class="space-y-3" aria-label="Upcoming club events">
            <h2 class="font-display text-fg text-lg font-semibold">Upcoming Schedule</h2>
            {#if upcomingScheduled.length === 0}
              <EmptyState testid="events-upcoming-empty" message="No upcoming scheduled events." />
            {:else}
              <div class="space-y-3" data-testid="events-upcoming-list">
                {#each upcomingScheduled as se (se.id)}
                  <Card testid={`upcoming-event-card-${se.id}`}>
                    <div class="flex flex-wrap items-start justify-between gap-4">
                      <div class="space-y-1.5">
                        <div class="flex flex-wrap items-center gap-2">
                          <a
                            href={`/events/scheduled/${se.id}`}
                            class="font-display text-fg hover:text-accent text-base font-semibold hover:underline"
                          >
                            {se.name}
                          </a>
                          <StatusBadge tone="info" label="Upcoming" />
                          {#if se.championship}
                            <StatusBadge tone="neutral" label={se.championship.name} />
                          {/if}
                          {#if se.tt_class}
                            <StatusBadge
                              tone="warn"
                              label={`${se.tt_class.name} · ${se.tt_class.max_hp} HP`}
                            />
                          {/if}
                          {#if se.time_trial}
                            <StatusBadge tone="neutral" label="Time Trial" />
                          {/if}
                        </div>
                        <p class="text-fg-muted text-xs">
                          {se.track_name ?? 'Track TBA'}
                          {#if se.num_laps > 0}
                            · <span class="font-mono tabular-nums">{se.num_laps}</span>
                            {se.num_laps === 1 ? 'lap' : 'laps'}
                          {/if}
                          {#if se.allowed_vehicle_types && se.allowed_vehicle_types.length > 0}
                            · {se.allowed_vehicle_types.join(', ')}
                          {/if}
                        </p>
                        {#if se.description}
                          <p class="text-fg-secondary text-sm">{se.description}</p>
                        {/if}
                      </div>

                      <div class="shrink-0 space-y-1.5 text-right">
                        <p class="text-accent font-mono text-sm font-semibold tabular-nums">
                          {formatRelativeCountdown(se.start_time, clockMs)}
                        </p>
                        <p class="text-fg-muted font-mono text-xs tabular-nums">
                          <time datetime={se.start_time}>{formatLocalDateTime(se.start_time)}</time>
                        </p>
                        <div class="flex flex-wrap justify-end gap-2 pt-1">
                          {#if se.discord_url}
                            <a
                              href={se.discord_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              class="btn-secondary text-xs"
                            >
                              Discord Event
                            </a>
                          {/if}
                          <a href={`/events/scheduled/${se.id}`} class="btn-secondary text-xs">
                            Event Details
                          </a>
                        </div>
                      </div>
                    </div>
                  </Card>
                {/each}
              </div>
            {/if}
          </section>

          <section class="space-y-3" aria-label="Past club events and rankings">
            <h2 class="font-display text-fg text-lg font-semibold">
              Past Club Events &amp; Rankings
            </h2>
            {#if pastScheduled.length === 0}
              <EmptyState
                testid="events-past-scheduled-empty"
                message="No completed club events recorded yet."
              />
            {:else}
              <div class="space-y-3" data-testid="events-past-scheduled-list">
                {#each pastScheduled as se (se.id)}
                  <Card testid={`past-scheduled-card-${se.id}`}>
                    <div class="flex flex-wrap items-start justify-between gap-4">
                      <div class="space-y-1.5">
                        <div class="flex flex-wrap items-center gap-2">
                          <a
                            href={`/events/scheduled/${se.id}`}
                            class="font-display text-fg hover:text-accent text-base font-semibold hover:underline"
                          >
                            {se.name}
                          </a>
                          {#if se.championship}
                            <StatusBadge tone="info" label={se.championship.name} />
                          {/if}
                          {#if se.tt_class}
                            <StatusBadge
                              tone="warn"
                              label={`${se.tt_class.name} · ${se.tt_class.max_hp} HP`}
                            />
                          {/if}
                          {#if se.time_trial}
                            <StatusBadge tone="neutral" label="Time Trial" />
                          {/if}
                        </div>
                        <p class="text-fg-muted text-xs">
                          {se.track_name ?? 'Custom route'}
                          {#if se.num_laps > 0}
                            · <span class="font-mono tabular-nums">{se.num_laps}</span>
                            {se.num_laps === 1 ? 'lap' : 'laps'}
                          {/if}
                          · <span class="font-mono tabular-nums">{se.run_count}</span>
                          {se.run_count === 1 ? 'run' : 'runs'}
                          · <span class="font-mono tabular-nums">{se.participant_count}</span>
                          {se.participant_count === 1 ? 'racer' : 'racers'}
                          ·
                          <time class="font-mono tabular-nums" datetime={se.start_time}>
                            {formatLocalDateTime(se.start_time)}
                          </time>
                        </p>
                        {#if se.podium.length > 0}
                          <div class="flex flex-wrap gap-2 pt-1 text-xs">
                            {#each se.podium as entry (entry.position)}
                              <span class="badge gap-1.5">
                                <span class="text-fg-muted font-mono font-semibold tabular-nums">
                                  #{entry.position}
                                </span>
                                <span class="text-fg">{entry.character_name}</span>
                                {#if entry.points !== undefined && entry.points !== null}
                                  <span class="text-accent font-mono tabular-nums">
                                    {entry.points} pts
                                  </span>
                                {:else if entry.net_time !== null}
                                  <span class="text-fg-muted font-mono tabular-nums">
                                    {formatRaceTime(entry.net_time)}
                                  </span>
                                {/if}
                              </span>
                            {/each}
                          </div>
                        {/if}
                      </div>

                      <div class="shrink-0 space-y-1.5 text-right">
                        {#if se.winner_name}
                          <p class="text-fg-muted text-xs">
                            Winner: <span class="text-ok font-semibold">{se.winner_name}</span>
                          </p>
                        {/if}
                        {#if se.best_time !== null}
                          <p class="text-fg-secondary font-mono text-xs tabular-nums">
                            Best Time: {formatRaceTime(se.best_time)}
                          </p>
                        {/if}
                        <div class="flex flex-wrap justify-end gap-2 pt-1">
                          <a href={`/events/scheduled/${se.id}`} class="btn-secondary text-xs">
                            Rankings &amp; Runs
                          </a>
                        </div>
                      </div>
                    </div>
                  </Card>
                {/each}
              </div>
            {/if}
          </section>
        </div>
      {/if}
    {:else if activeTab === 'live'}
      {#if data.events.data.live.length === 0}
        <EmptyState
          testid="events-live-empty"
          message="No live in-game races running right now. Check Club Events for upcoming schedules."
        />
      {:else}
        <div class="grid gap-4 md:grid-cols-2" data-testid="events-live-list">
          {#each data.events.data.live as event (event.id)}
            <Card testid={`live-event-card-${event.id}`}>
              <div class="space-y-3">
                <div class="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <a
                      href={`/events/${event.id}`}
                      class="font-display text-fg hover:text-accent text-lg font-semibold hover:underline"
                    >
                      {event.name}
                    </a>
                    <p class="text-fg-muted mt-0.5 text-xs">
                      {event.track_name ?? 'Custom track'}
                      {#if event.num_laps > 0}
                        · <span class="font-mono tabular-nums">{event.num_laps}</span>
                        {event.num_laps === 1 ? 'lap' : 'laps'}
                      {/if}
                      · <span class="font-mono tabular-nums">{event.participant_count}</span>
                      {event.participant_count === 1 ? 'racer' : 'racers'}
                    </p>
                    {#if event.scheduled_event_id && event.scheduled_event_name}
                      <p class="text-fg-muted mt-1 text-xs">
                        Club event:
                        <a
                          href={`/events/scheduled/${event.scheduled_event_id}`}
                          class="text-accent hover:underline"
                        >
                          {event.scheduled_event_name}
                        </a>
                      </p>
                    {:else}
                      <p class="text-fg-muted mt-1 text-xs">Standalone race</p>
                    {/if}
                  </div>
                </div>

                <EventStatusBadges
                  state={event.state}
                  stateLabel={event.state_label}
                  legality={event.race_legality}
                  ttClass={event.tt_class}
                  isParticipating={event.is_participating}
                  isOwner={event.is_owner}
                />

                {#if event.top_standings.length > 0}
                  <div class="border-accent bg-panel border-l-2 p-3">
                    <p class="text-fg-muted mb-2 text-xs font-semibold">Live standings preview</p>
                    <ul class="divide-rule divide-y text-xs">
                      {#each event.top_standings as standing (standing.position)}
                        <li class="flex items-center justify-between gap-2 py-1">
                          <span class="text-fg truncate">
                            <span class="text-fg-muted font-mono font-semibold tabular-nums">
                              #{standing.position}
                            </span>
                            {standing.character_name}
                          </span>
                          <span class="text-fg-secondary shrink-0 font-mono tabular-nums">
                            {#if standing.finished && standing.net_time !== null}
                              {formatRaceTime(standing.net_time)}
                            {:else}
                              Lap {standing.laps}
                            {/if}
                          </span>
                        </li>
                      {/each}
                    </ul>
                  </div>
                {/if}

                <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <a href={`/events/${event.id}`} class="btn-secondary text-xs"> View Run </a>

                  {#if event.is_participating}
                    <button
                      type="button"
                      data-testid={`repair-event-${event.id}`}
                      disabled={repairBusyId !== null}
                      onclick={() => void requestInEventRepair(event.id)}
                      class="btn-primary text-xs"
                    >
                      {repairBusyId === event.id ? 'Requesting…' : 'In-Event Repair'}
                    </button>
                  {/if}
                </div>

                {#if repairFeedback && repairFeedback.eventId === event.id}
                  <p
                    role={repairFeedback.ok ? 'status' : 'alert'}
                    data-testid={`repair-feedback-${event.id}`}
                    class="text-xs {repairFeedback.ok ? 'text-ok' : 'text-danger'}"
                  >
                    {repairFeedback.message}
                  </p>
                {/if}
              </div>
            </Card>
          {/each}
        </div>
      {/if}
    {:else if activeTab === 'past'}
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <p class="text-fg-muted text-xs">
            Individual in-game race runs — both heats inside club events and standalone server runs.
          </p>
          <div class="flex items-center gap-1.5" role="group" aria-label="Filter race runs">
            {#each [{ id: 'all', label: 'All runs' }, { id: 'club', label: 'Club event runs' }, { id: 'standalone', label: 'Standalone runs' }] as option (option.id)}
              <button
                type="button"
                onclick={() => (pastFilter = option.id as 'all' | 'club' | 'standalone')}
                class="rounded-[2px] border px-2.5 py-1 text-xs transition {pastFilter === option.id
                  ? 'border-accent bg-accent-soft text-accent font-medium'
                  : 'border-rule bg-panel text-fg-secondary hover:bg-hover hover:text-fg'}"
              >
                {option.label}
              </button>
            {/each}
          </div>
        </div>

        {#if filteredPastRuns.length === 0}
          <EmptyState
            testid="events-past-empty"
            message="No matching completed runs recorded yet."
          />
        {:else}
          <div class="space-y-3" data-testid="events-past-list">
            {#each filteredPastRuns as past (past.id)}
              <Card testid={`past-event-card-${past.id}`}>
                <div class="flex flex-wrap items-start justify-between gap-4">
                  <div class="space-y-1.5">
                    <div class="flex flex-wrap items-center gap-2">
                      <a
                        href={`/events/${past.id}`}
                        class="font-display text-fg hover:text-accent text-base font-semibold hover:underline"
                      >
                        {past.name}
                      </a>
                      <StatusBadge
                        tone={legalityBadgeTone(past.race_legality)}
                        label={legalityLabel(past.race_legality)}
                      />
                      {#if past.scheduled_event_id && past.scheduled_event_name}
                        <a
                          href={`/events/scheduled/${past.scheduled_event_id}`}
                          class="badge text-accent hover:underline"
                        >
                          {past.scheduled_event_name}
                        </a>
                      {:else}
                        <StatusBadge tone="neutral" label="Standalone" />
                      {/if}
                    </div>
                    <p class="text-fg-muted text-xs">
                      {past.track_name ?? 'Unknown track'}
                      {#if past.num_laps > 0}
                        · <span class="font-mono tabular-nums">{past.num_laps}</span>
                        {past.num_laps === 1 ? 'lap' : 'laps'}
                      {/if}
                      · <span class="font-mono tabular-nums">{past.participant_count}</span>
                      {past.participant_count === 1 ? 'racer' : 'racers'}
                      ·
                      <time class="font-mono tabular-nums" datetime={past.start_time}
                        >{formatLocalDateTime(past.start_time)}</time
                      >
                    </p>
                    {#if past.podium.length > 0}
                      <div class="flex flex-wrap gap-2 pt-1 text-xs">
                        {#each past.podium as entry (entry.position)}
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
                    {#if past.winner_name}
                      <p class="text-fg-muted text-xs">
                        Winner: <span class="text-ok font-semibold">{past.winner_name}</span>
                      </p>
                    {/if}
                    {#if past.best_time !== null}
                      <p class="text-fg-secondary font-mono text-xs tabular-nums">
                        Time: {formatRaceTime(past.best_time)}
                      </p>
                    {/if}
                    <a href={`/events/${past.id}`} class="btn-secondary text-xs"> Full Results </a>
                  </div>
                </div>
              </Card>
            {/each}
          </div>
        {/if}
      </div>
    {:else}
      <ChampionshipStandingsPanel
        championships={data.championships}
        selectedId={selectedChampId}
        {personalStandings}
        {teamStandings}
        loading={standingsLoading}
        error={standingsError}
        onSelect={(id) => void selectChampionship(id)}
      />
    {/if}
  {/if}
</section>
