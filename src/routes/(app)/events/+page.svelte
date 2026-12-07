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
  } from '$lib/components/events/eventFormat';
  import Card from '$lib/components/ui/Card.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import Tabs, { type TabItem } from '$lib/components/ui/Tabs.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  let activeTab = $derived<EventsTabId>(parseEventsTab(data.tab));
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
  const upcomingCount = $derived(data.events.state === 'ok' ? data.events.data.upcoming.length : 0);
  const pastCount = $derived(data.events.state === 'ok' ? data.events.data.past.length : 0);
  const champCount = $derived(data.championships.length);

  const tabs: TabItem[] = $derived([
    { id: 'live', label: `Live (${liveCount})` },
    { id: 'upcoming', label: `Upcoming (${upcomingCount})` },
    { id: 'past', label: `Past (${pastCount})` },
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
      description="Live races, upcoming schedule, completed runs, and championship standings."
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
    <Tabs {tabs} bind:activeTab label="Event sections" onChange={handleTabChange} />

    {#if activeTab === 'live'}
      {#if data.events.data.live.length === 0}
        <EmptyState
          testid="events-live-empty"
          message="No live events running right now. Check Upcoming for scheduled races."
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
                  <a href={`/events/${event.id}`} class="btn-secondary text-xs"> View Event </a>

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
    {:else if activeTab === 'upcoming'}
      {#if data.events.data.upcoming.length === 0}
        <EmptyState testid="events-upcoming-empty" message="No upcoming scheduled events." />
      {:else}
        <div class="space-y-3" data-testid="events-upcoming-list">
          {#each data.events.data.upcoming as se (se.id)}
            <Card testid={`upcoming-event-card-${se.id}`}>
              <div class="flex flex-wrap items-start justify-between gap-4">
                <div class="space-y-1.5">
                  <div class="flex flex-wrap items-center gap-2">
                    <h2 class="font-display text-fg text-base font-semibold">{se.name}</h2>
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
                </div>
              </div>
            </Card>
          {/each}
        </div>
      {/if}
    {:else if activeTab === 'past'}
      {#if data.events.data.past.length === 0}
        <EmptyState testid="events-past-empty" message="No completed events recorded yet." />
      {:else}
        <div class="space-y-3" data-testid="events-past-list">
          {#each data.events.data.past as past (past.id)}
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
