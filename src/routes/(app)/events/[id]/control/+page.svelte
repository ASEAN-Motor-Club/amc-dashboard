<script lang="ts">
  import { deserialize } from '$app/forms';
  import type {
    EventControlAction,
    EventControlResponse,
    EventLegality,
    EventLegalityResponse,
    EventResultRow,
    EventStandingsResponse,
  } from '$lib/api/types/events';
  import CharacterScope from '$lib/components/CharacterScope.svelte';
  import FetchError from '$lib/components/FetchError.svelte';
  import EventControlPanel from '$lib/components/events/EventControlPanel.svelte';
  import EventResultsTable from '$lib/components/events/EventResultsTable.svelte';
  import EventStatusBadges from '$lib/components/events/EventStatusBadges.svelte';
  import {
    eventControlErrorMessage,
    formatLocalDateTime,
  } from '$lib/components/events/eventFormat';
  import Card from '$lib/components/ui/Card.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import type { PageData } from './$types';

  const POLL_INTERVAL_MS = 5_000;

  let { data }: { data: PageData } = $props();

  const initialDetail = $derived(data.detail?.state === 'ok' ? data.detail.data : null);
  const initialStandings = $derived(data.standings?.state === 'ok' ? data.standings.data : null);

  let eventState = $derived<number>(initialStandings?.state ?? initialDetail?.state ?? 0);
  let stateLabel = $derived<string>(
    initialStandings?.state_label ?? initialDetail?.state_label ?? 'Unknown',
  );
  let legality = $derived<EventLegality>(
    initialStandings?.race_legality ?? initialDetail?.race_legality ?? 'legal',
  );
  let standings = $derived<EventResultRow[]>(
    initialStandings?.standings ?? initialDetail?.participants ?? [],
  );
  let lastPolledAt = $state<string | null>(null);

  let autoRefresh = $derived<boolean>(Boolean(initialDetail && eventState < 3));
  let polling = $state<boolean>(false);
  let pollError = $state<string | null>(null);

  let busyAction = $state<EventControlAction | 'legality' | null>(null);
  let feedback = $state<{ ok: boolean; message: string } | null>(null);

  const isLive = $derived(eventState < 3);

  async function refreshStandings(): Promise<void> {
    if (polling || !initialDetail) return;
    polling = true;
    pollError = null;
    try {
      const response = await fetch('?/standings', {
        method: 'POST',
        headers: {
          'content-type': 'application/x-www-form-urlencoded',
          'x-sveltekit-action': 'true',
        },
        body: '',
      });
      const result = deserialize<Record<string, unknown>, { code?: string }>(await response.text());
      if (result.type === 'success' && result.data) {
        const payload = result.data as unknown as EventStandingsResponse;
        standings = payload.standings ?? [];
        eventState = payload.state;
        stateLabel = payload.state_label;
        legality = payload.race_legality;
        lastPolledAt = payload.updated_at ?? new Date().toISOString();
        if (payload.state >= 3) {
          autoRefresh = false;
        }
      } else {
        pollError = 'Could not refresh live standings.';
      }
    } catch {
      pollError = 'Network error refreshing live standings.';
    } finally {
      polling = false;
    }
  }

  $effect(() => {
    if (!initialDetail || data.forbidden || !autoRefresh || !isLive) return;
    const timer = setInterval(() => {
      void refreshStandings();
    }, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  });

  function describeControlSuccess(payload: EventControlResponse): string {
    switch (payload.action) {
      case 'setup':
        return 'Event setup pushed to the game server.';
      case 'grid': {
        const placed = payload.detail?.placed;
        return typeof placed === 'number'
          ? `Auto grid placed ${placed} ${placed === 1 ? 'driver' : 'drivers'} on the starting grid.`
          : 'Auto grid completed.';
      }
      case 'countdown':
        return `Countdown (${String(payload.detail?.countdown_seconds ?? 5)}s) started in game.`;
      case 'staggered':
        return `Staggered start initiated (${String(payload.detail?.stagger_delay_seconds ?? 20)}s interval).`;
    }
  }

  async function handleControl(
    action: EventControlAction,
    params: {
      countdown_seconds?: number;
      stagger_delay_seconds?: number;
      grid_event_id?: string;
    } = {},
  ): Promise<void> {
    if (busyAction !== null) return;
    busyAction = action;
    feedback = null;
    try {
      const entries: Record<string, string> = { action };
      if (params.countdown_seconds !== undefined) {
        entries.countdown_seconds = String(params.countdown_seconds);
      }
      if (params.stagger_delay_seconds !== undefined) {
        entries.stagger_delay_seconds = String(params.stagger_delay_seconds);
      }
      if (params.grid_event_id !== undefined) {
        entries.grid_event_id = params.grid_event_id;
      }

      const response = await fetch('?/control', {
        method: 'POST',
        headers: {
          'content-type': 'application/x-www-form-urlencoded',
          'x-sveltekit-action': 'true',
        },
        body: new URLSearchParams(entries).toString(),
      });
      const result = deserialize<Record<string, unknown>, { code?: string }>(await response.text());
      if (result.type === 'success' && result.data) {
        const payload = result.data as unknown as EventControlResponse;
        feedback = { ok: true, message: describeControlSuccess(payload) };
        void refreshStandings();
      } else if (result.type === 'failure') {
        feedback = {
          ok: false,
          message: eventControlErrorMessage(result.data?.code),
        };
      } else {
        feedback = { ok: false, message: 'Unexpected error running event control.' };
      }
    } catch {
      feedback = { ok: false, message: 'Network error running event control.' };
    } finally {
      busyAction = null;
    }
  }

  async function handleToggleLegality(
    nextLegality: EventLegality,
    announce: boolean,
  ): Promise<void> {
    if (busyAction !== null) return;
    busyAction = 'legality';
    feedback = null;
    try {
      const response = await fetch('?/legality', {
        method: 'POST',
        headers: {
          'content-type': 'application/x-www-form-urlencoded',
          'x-sveltekit-action': 'true',
        },
        body: new URLSearchParams({
          legality: nextLegality,
          announce: announce ? 'true' : 'false',
        }).toString(),
      });
      const result = deserialize<Record<string, unknown>, { code?: string }>(await response.text());
      if (result.type === 'success' && result.data) {
        const payload = result.data as unknown as EventLegalityResponse;
        legality = payload.race_legality;
        feedback = {
          ok: true,
          message: `Event marked as ${payload.race_legality.toUpperCase()}${
            payload.announced ? ' and announced in game.' : '.'
          }`,
        };
      } else if (result.type === 'failure') {
        feedback = {
          ok: false,
          message: eventControlErrorMessage(result.data?.code),
        };
      }
    } catch {
      feedback = { ok: false, message: 'Network error updating event legality.' };
    } finally {
      busyAction = null;
    }
  }
</script>

<svelte:head>
  <title>
    {initialDetail ? `${initialDetail.name} · ` : ''}Event Control Room · AMC Player Dashboard
  </title>
</svelte:head>

<section class="mx-auto max-w-5xl space-y-6">
  <div class="flex flex-wrap items-center justify-between gap-2">
    <div class="flex items-center gap-3 text-sm">
      {#if data.eventId}
        <a href={`/events/${data.eventId}`} class="text-sky-300 hover:underline">← Event Detail</a>
        <span class="text-slate-600">/</span>
      {/if}
      <a href="/events" class="text-slate-400 hover:text-slate-200 hover:underline">All Events</a>
    </div>
    <CharacterScope
      characterGuid={data.selectedCharacter?.guid ?? null}
      characterName={data.selectedCharacter?.name ?? null}
    />
  </div>

  {#if data.invalidId || (data.detail?.state === 'error' && data.detail.status === 404)}
    <PageHeader title="Event not found" description="This event ID does not exist." />
    <EmptyState
      testid="control-not-found"
      message="No matching event was found. It may have been removed or never existed."
    />
  {:else if data.detail && data.detail.state !== 'ok'}
    <PageHeader title="Event Control Room" description="Live race direction and start control." />
    <FetchError
      state={data.detail.state === 'error' ? 'error' : data.detail.state}
      resource="event control"
      status={data.detail.state === 'error' ? data.detail.status : undefined}
    />
  {:else if data.forbidden}
    <PageHeader
      title="Event Control Room"
      description="Only the event host or race staff can access live controls."
    />
    <Card testid="control-forbidden">
      <div class="space-y-3 text-sm text-slate-300">
        <p class="font-medium text-rose-300">403 — Permission denied</p>
        <p class="text-xs text-slate-400">
          Your active character is neither the host of this event nor an administrator. Switch to
          the host character or return to the event standings page.
        </p>
        {#if data.eventId}
          <a
            href={`/events/${data.eventId}`}
            class="inline-block rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-700"
          >
            Back to Event Standings
          </a>
        {/if}
      </div>
    </Card>
  {:else if initialDetail}
    <PageHeader
      title={`${initialDetail.name} · Control Room`}
      description="Manage track setup, starting grid, countdowns, staggered starts, and race legality."
    />

    <EventStatusBadges
      state={eventState}
      {stateLabel}
      {legality}
      ttClass={initialDetail.race_setup?.max_hp && initialDetail.race_setup?.tt_class_name
        ? {
            id: 0,
            name: initialDetail.race_setup.tt_class_name,
            max_hp: initialDetail.race_setup.max_hp,
          }
        : null}
      isParticipating={initialDetail.is_participating}
      isOwner={initialDetail.is_owner}
    />

    <EventControlPanel
      detail={initialDetail}
      {legality}
      {busyAction}
      {feedback}
      onControl={handleControl}
      onToggleLegality={handleToggleLegality}
    />

    <div class="flex flex-wrap items-center justify-between gap-3 pt-2">
      <h2 class="text-lg font-semibold text-slate-100">Live Standings Preview</h2>

      <div class="flex flex-wrap items-center gap-3">
        {#if lastPolledAt}
          <span class="text-xs text-slate-400 tabular-nums" role="status">
            Updated {formatLocalDateTime(lastPolledAt)}
          </span>
        {/if}

        {#if isLive}
          <label class="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              data-testid="control-autorefresh-toggle"
              bind:checked={autoRefresh}
              class="h-4 w-4 rounded border-slate-700 bg-slate-950 text-sky-500"
            />
            Auto-refresh (5s)
          </label>
        {/if}

        <button
          type="button"
          data-testid="control-standings-refresh-btn"
          disabled={polling}
          onclick={() => void refreshStandings()}
          class="rounded-md border border-slate-700 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-800 disabled:opacity-50"
        >
          {polling ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>
    </div>

    {#if pollError}
      <p class="text-xs text-amber-300" role="alert" data-testid="control-poll-error">
        {pollError}
      </p>
    {/if}

    <EventResultsTable results={standings} {eventState} />
  {/if}
</section>
