<script lang="ts">
  import { deserialize } from '$app/forms';
  import type {
    EventLegality,
    EventLegalityResponse,
    EventResultRow,
    EventStandingsResponse,
    FastestLapSummary,
  } from '$lib/api/types/events';
  import CharacterScope from '$lib/components/CharacterScope.svelte';
  import FetchError from '$lib/components/FetchError.svelte';
  import EventPodium from '$lib/components/events/EventPodium.svelte';
  import EventResultsTable from '$lib/components/events/EventResultsTable.svelte';
  import EventStatusBadges from '$lib/components/events/EventStatusBadges.svelte';
  import { formatLocalDateTime, repairErrorMessage } from '$lib/components/events/eventFormat';
  import Card from '$lib/components/ui/Card.svelte';
  import ConfirmModal from '$lib/components/ui/ConfirmModal.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import type { PageData } from './$types';

  const POLL_INTERVAL_MS = 5_000;

  let { data }: { data: PageData } = $props();

  const initialDetail = $derived(data.detail?.state === 'ok' ? data.detail.data : null);
  const initialResults = $derived(data.results?.state === 'ok' ? data.results.data : null);

  let eventState = $derived<number>(initialDetail?.state ?? 0);
  let stateLabel = $derived<string>(initialDetail?.state_label ?? 'Unknown');
  let legality = $derived<EventLegality>(initialDetail?.race_legality ?? 'legal');
  let standings = $derived<EventResultRow[]>(
    initialResults?.results ?? initialDetail?.participants ?? [],
  );
  let fastestLap = $derived<FastestLapSummary | null>(initialResults?.fastest_lap ?? null);
  let lastPolledAt = $state<string | null>(null);

  let autoRefresh = $derived<boolean>(Boolean(initialDetail && initialDetail.state < 3));
  let polling = $state<boolean>(false);
  let pollError = $state<string | null>(null);

  let legalityModalOpen = $state<boolean>(false);
  let legalityBusy = $state<boolean>(false);
  let announceLegality = $state<boolean>(true);
  let legalityFeedback = $state<{ ok: boolean; message: string } | null>(null);

  let repairBusy = $state<boolean>(false);
  let repairFeedback = $state<{ ok: boolean; message: string } | null>(null);

  const isLive = $derived(eventState < 3);
  const nextLegality = $derived<EventLegality>(legality === 'illegal' ? 'legal' : 'illegal');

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
        fastestLap = payload.fastest_lap ?? null;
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
    if (!initialDetail || !autoRefresh || !isLive) return;
    const timer = setInterval(() => {
      void refreshStandings();
    }, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  });

  async function confirmLegalityToggle(): Promise<void> {
    if (legalityBusy) return;
    legalityBusy = true;
    legalityFeedback = null;
    try {
      const response = await fetch('?/legality', {
        method: 'POST',
        headers: {
          'content-type': 'application/x-www-form-urlencoded',
          'x-sveltekit-action': 'true',
        },
        body: new URLSearchParams({
          legality: nextLegality,
          announce: announceLegality ? 'true' : 'false',
        }).toString(),
      });
      const result = deserialize<Record<string, unknown>, { code?: string }>(await response.text());
      if (result.type === 'success' && result.data) {
        const payload = result.data as unknown as EventLegalityResponse;
        legality = payload.race_legality;
        legalityModalOpen = false;
        legalityFeedback = {
          ok: true,
          message: `Event marked as ${payload.race_legality === 'illegal' ? 'illegal' : 'legal'}${
            payload.announced ? ' and announced in game.' : '.'
          }`,
        };
      } else if (result.type === 'failure') {
        legalityModalOpen = false;
        legalityFeedback = {
          ok: false,
          message:
            result.data?.code === 'forbidden'
              ? 'Only the event host or an admin can change event legality.'
              : 'Could not update event legality.',
        };
      }
    } catch {
      legalityModalOpen = false;
      legalityFeedback = {
        ok: false,
        message: 'Network error updating event legality.',
      };
    } finally {
      legalityBusy = false;
    }
  }

  async function requestInEventRepair(): Promise<void> {
    if (repairBusy) return;
    repairBusy = true;
    repairFeedback = null;
    try {
      const response = await fetch('?/repair', {
        method: 'POST',
        headers: {
          'content-type': 'application/x-www-form-urlencoded',
          'x-sveltekit-action': 'true',
        },
        body: '',
      });
      const result = deserialize<{ status?: string }, { code?: string }>(await response.text());
      if (result.type === 'success') {
        repairFeedback = {
          ok: true,
          message: 'Vehicle repair requested in game.',
        };
      } else if (result.type === 'failure') {
        repairFeedback = {
          ok: false,
          message: repairErrorMessage(result.data?.code),
        };
      } else {
        repairFeedback = {
          ok: false,
          message: 'Could not request vehicle repair right now.',
        };
      }
    } catch {
      repairFeedback = {
        ok: false,
        message: 'Network error requesting vehicle repair.',
      };
    } finally {
      repairBusy = false;
    }
  }
</script>

<svelte:head>
  <title>{initialDetail ? `${initialDetail.name} · ` : ''}Event detail · AMC Player Dashboard</title
  >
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
    <PageHeader title="Event not found" description="This event ID does not exist." />
    <EmptyState
      testid="event-not-found"
      message="No matching event was found. It may have been removed or never existed."
    />
  {:else if data.detail && data.detail.state !== 'ok'}
    <PageHeader title="Event detail" description="Event participants, results, and legality." />
    <FetchError
      state={data.detail.state === 'error' ? 'error' : data.detail.state}
      resource="event detail"
      status={data.detail.state === 'error' ? data.detail.status : undefined}
    />
  {:else if initialDetail}
    <Card testid="event-header-card">
      <div class="space-y-4">
        {#if initialDetail.scheduled_event}
          {@const se = initialDetail.scheduled_event}
          <div
            data-testid="event-parent-scheduled"
            class="border-accent bg-panel flex flex-wrap items-center justify-between gap-2 border-l-2 px-3 py-2 text-xs"
          >
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-fg-muted">Part of Club Event:</span>
              <a
                href={`/events/scheduled/${se.id}`}
                class="text-accent font-semibold hover:underline"
              >
                {se.name}
              </a>
              {#if se.championship}
                <StatusBadge tone="info" label={se.championship.name} />
              {/if}
            </div>
            {#if se.discord_url}
              <a
                href={se.discord_url}
                target="_blank"
                rel="noopener noreferrer"
                class="text-fg-secondary hover:text-accent hover:underline"
              >
                Discord Event →
              </a>
            {/if}
          </div>
        {/if}

        <div class="flex flex-wrap items-start justify-between gap-4">
          <div class="space-y-2">
            <h1 class="font-display text-fg text-2xl font-semibold">{initialDetail.name}</h1>
            <div class="flex flex-wrap items-center gap-1.5">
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
              {#if !initialDetail.scheduled_event}
                <StatusBadge
                  tone="neutral"
                  label="Standalone race"
                  testid="event-standalone-badge"
                />
              {/if}
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            {#if initialDetail.is_participating && isLive}
              <button
                type="button"
                data-testid="event-detail-repair"
                disabled={repairBusy}
                onclick={() => void requestInEventRepair()}
                class="btn-primary text-xs"
              >
                {repairBusy ? 'Requesting…' : 'In-Event Vehicle Repair'}
              </button>
            {/if}

            {#if initialDetail.can_control}
              <button
                type="button"
                data-testid="event-legality-toggle"
                onclick={() => (legalityModalOpen = true)}
                class="rounded-[2px] border px-3 py-1.5 text-xs font-semibold transition {legality ===
                'illegal'
                  ? 'border-ok-line bg-ok-soft text-ok hover:bg-hover'
                  : 'border-danger-line bg-danger-soft text-danger hover:bg-hover'}"
              >
                {legality === 'illegal' ? 'Mark as Legal' : 'Mark as Illegal'}
              </button>

              <a
                href={`/events/${initialDetail.id}/control`}
                data-testid="event-control-link"
                class="btn-secondary text-xs"
              >
                Live Control
              </a>
            {/if}
          </div>
        </div>

        <dl class="border-rule grid gap-3 border-t pt-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt class="text-fg-muted">Track</dt>
            <dd class="text-fg mt-0.5 font-medium">
              {initialDetail.race_setup?.track_name ?? 'Custom route'}
            </dd>
          </div>
          <div>
            <dt class="text-fg-muted">Laps / sections</dt>
            <dd class="text-fg mt-0.5 font-mono font-medium tabular-nums">
              {initialDetail.race_setup?.num_laps ?? 0} laps ·
              {initialDetail.race_setup?.num_sections ?? 0} sections
            </dd>
          </div>
          <div>
            <dt class="text-fg-muted">Host</dt>
            <dd class="text-fg mt-0.5 font-medium">
              {initialDetail.owner?.name ?? 'System'}
            </dd>
          </div>
          <div>
            <dt class="text-fg-muted">Started</dt>
            <dd class="text-fg mt-0.5 font-mono font-medium tabular-nums">
              {formatLocalDateTime(initialDetail.start_time)}
            </dd>
          </div>
        </dl>

        {#if initialDetail.race_setup}
          {@const setup = initialDetail.race_setup}
          <div class="border-rule text-fg-secondary flex flex-wrap gap-4 border-t pt-3 text-xs">
            {#if setup.max_hp}
              <span>
                <span class="text-fg-muted">Max power:</span>
                <strong class="text-fg font-mono tabular-nums">{setup.max_hp} HP</strong>
              </span>
            {/if}
            {#if setup.allowed_vehicle_types.length > 0}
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

        {#if legalityFeedback}
          <p
            role={legalityFeedback.ok ? 'status' : 'alert'}
            data-testid="legality-feedback"
            class="border-l-2 px-3 py-2 text-xs {legalityFeedback.ok
              ? 'border-ok bg-ok-soft text-ok'
              : 'border-danger bg-danger-soft text-danger'}"
          >
            {legalityFeedback.message}
          </p>
        {/if}

        {#if repairFeedback}
          <p
            role={repairFeedback.ok ? 'status' : 'alert'}
            data-testid="detail-repair-feedback"
            class="border-l-2 px-3 py-2 text-xs {repairFeedback.ok
              ? 'border-ok bg-ok-soft text-ok'
              : 'border-danger bg-danger-soft text-danger'}"
          >
            {repairFeedback.message}
          </p>
        {/if}
      </div>
    </Card>

    <div class="flex flex-wrap items-center justify-between gap-3">
      <h2 class="font-display text-fg text-lg font-semibold">
        {isLive ? 'Live Standings' : 'Official Results'}
      </h2>

      <div class="flex flex-wrap items-center gap-3">
        {#if lastPolledAt}
          <span class="text-fg-muted font-mono text-xs tabular-nums" role="status">
            Updated {formatLocalDateTime(lastPolledAt)}
          </span>
        {/if}

        {#if isLive}
          <label class="text-fg-secondary inline-flex cursor-pointer items-center gap-2 text-xs">
            <input
              type="checkbox"
              data-testid="standings-autorefresh-toggle"
              bind:checked={autoRefresh}
              class="border-rule-strong bg-sunk accent-accent h-4 w-4 rounded-[2px] border"
            />
            Auto-refresh (5s)
          </label>
        {/if}

        <button
          type="button"
          data-testid="standings-refresh-btn"
          disabled={polling}
          onclick={() => void refreshStandings()}
          class="btn-secondary text-xs"
        >
          {polling ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>
    </div>

    {#if pollError}
      <p class="state-warning text-xs" role="alert" data-testid="standings-poll-error">
        {pollError}
      </p>
    {/if}

    <EventPodium results={standings} {fastestLap} />

    <EventResultsTable results={standings} {eventState} />

    <ConfirmModal
      bind:open={legalityModalOpen}
      title={nextLegality === 'illegal' ? 'Mark event as illegal?' : 'Mark event as legal?'}
      description={nextLegality === 'illegal'
        ? 'Illegal races enforce start-line disqualification, the 60-second police broadcast, and race Wanted stars.'
        : 'Legal races remove the underground criminal enforcement and Wanted stars.'}
      confirmLabel={nextLegality === 'illegal' ? 'Mark Illegal' : 'Mark Legal'}
      tone={nextLegality === 'illegal' ? 'danger' : 'primary'}
      busy={legalityBusy}
      onConfirm={confirmLegalityToggle}
    >
      <label class="text-fg-secondary flex items-center gap-2 text-xs">
        <input
          type="checkbox"
          bind:checked={announceLegality}
          class="border-rule-strong bg-sunk accent-accent h-4 w-4 rounded-[2px] border"
        />
        Announce legality change in in-game chat
      </label>
    </ConfirmModal>
  {/if}
</section>
