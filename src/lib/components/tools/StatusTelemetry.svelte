<script lang="ts">
  import { invalidateAll, replaceState } from '$app/navigation';
  import FetchError from '$lib/components/FetchError.svelte';
  import LineChart from '$lib/components/charts/LineChart.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import Table from '$lib/components/ui/Table.svelte';
  import { formatAmount, formatDate } from '$lib/format';
  import {
    FD_SETSIZE,
    fdHealth,
    formatBytes,
    formatStatusTime,
    fpsHealth,
    statusToFpsSeries,
    statusToPlayerSeries,
  } from './toolsFormat';
  import {
    STATUS_WINDOW_OPTIONS,
    type ActivePlayer,
    type ActiveWorldEvent,
    type LiveGameEventSummary,
    type ServerStatusSample,
    type StatusWindowHours,
  } from './types';

  type FetchOutcome<T> =
    { state: 'ok'; data: T } | { state: 'empty' } | { state: 'error'; status: number };

  let {
    hours,
    latestStatus,
    history,
    players,
    activeEvents,
    liveEvents = [],
  }: {
    hours: StatusWindowHours;
    latestStatus: FetchOutcome<ServerStatusSample>;
    history: FetchOutcome<ServerStatusSample[]>;
    players: FetchOutcome<ActivePlayer[]>;
    activeEvents: FetchOutcome<ActiveWorldEvent[]>;
    liveEvents?: LiveGameEventSummary[];
  } = $props();

  let playerQuery = $state('');
  let refreshing = $state(false);
  // svelte-ignore state_referenced_locally
  let activeHours = $state<StatusWindowHours>(hours);
  // svelte-ignore state_referenced_locally
  let activeHistory = $state<FetchOutcome<ServerStatusSample[]>>(history);
  let windowAbort: AbortController | null = null;

  $effect(() => {
    activeHours = hours;
    activeHistory = history;
  });

  const playerSeries = $derived(
    activeHistory.state === 'ok' ? statusToPlayerSeries(activeHistory.data) : [],
  );
  const fpsSeries = $derived(
    activeHistory.state === 'ok' ? statusToFpsSeries(activeHistory.data) : [],
  );

  const filteredPlayers = $derived.by(() => {
    if (players.state !== 'ok') return [];
    const q = playerQuery.trim().toLowerCase();
    const sorted = [...players.data].sort((a, b) => a.name.localeCompare(b.name));
    if (!q) return sorted;
    return sorted.filter(
      (p) => p.name.toLowerCase().includes(q) || p.unique_id.toLowerCase().includes(q),
    );
  });

  const livePlayerCount = $derived(
    players.state === 'ok'
      ? players.data.length
      : latestStatus.state === 'ok'
        ? latestStatus.data.num_players
        : null,
  );

  async function refreshAll() {
    refreshing = true;
    try {
      await invalidateAll();
    } finally {
      refreshing = false;
    }
  }

  async function selectWindow(event: MouseEvent, option: StatusWindowHours) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return;
    }
    event.preventDefault();

    if (option === activeHours && activeHistory.state === 'ok' && !windowAbort) {
      return;
    }

    windowAbort?.abort();
    const controller = new AbortController();
    windowAbort = controller;

    activeHours = option;
    try {
      replaceState(`/status?hours=${option}`, {});
    } catch {
      // Ignore outside SvelteKit router (e.g. isolated component tests).
    }

    try {
      const response = await fetch(`/status/history?hours=${option}`, {
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;

      if (response.status === 204) {
        activeHistory = { state: 'ok', data: [] };
        return;
      }
      if (!response.ok) {
        activeHistory = { state: 'error', status: response.status };
        return;
      }

      const data = (await response.json()) as ServerStatusSample[];
      if (controller.signal.aborted) return;
      activeHistory = { state: 'ok', data: Array.isArray(data) ? data : [] };
    } catch {
      if (controller.signal.aborted) return;
      activeHistory = { state: 'error', status: 502 };
    } finally {
      if (windowAbort === controller) {
        windowAbort = null;
      }
    }
  }
</script>

<div class="space-y-6" data-testid="status-telemetry">
  <!-- Controls bar -->
  <div class="flex flex-wrap items-center justify-between gap-3">
    <nav aria-label="Status history window" class="flex flex-wrap gap-1.5">
      {#each STATUS_WINDOW_OPTIONS as option (option)}
        <a
          href={`/status?hours=${option}`}
          data-sveltekit-preload-data="off"
          aria-current={option === activeHours ? 'page' : undefined}
          onclick={(event) => void selectWindow(event, option)}
          class="rounded-[2px] border px-2.5 py-1 font-mono text-xs font-medium transition {option ===
          activeHours
            ? 'border-accent bg-accent-soft text-accent'
            : 'border-rule bg-panel text-fg-secondary hover:bg-hover hover:text-fg'}"
        >
          {option}h
        </a>
      {/each}
    </nav>

    <div class="flex items-center gap-3">
      {#if latestStatus.state === 'ok'}
        <span data-testid="status-last-sample" class="text-fg-muted font-mono text-xs">
          Last sample: {formatDate(latestStatus.data.timestamp, true)}
        </span>
      {/if}
      <button
        type="button"
        data-testid="status-refresh-btn"
        disabled={refreshing}
        onclick={refreshAll}
        class="btn-secondary"
      >
        {refreshing ? 'Refreshing...' : 'Refresh'}
      </button>
    </div>
  </div>

  <!-- Summary Metrics -->
  {#if latestStatus.state === 'ok'}
    {@const s = latestStatus.data}
    {@const fpsState = fpsHealth(s.fps)}
    {@const fdState = fdHealth(s.fd_max_num)}
    <div
      class="metric-strip divide-rule divide-y sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4"
      data-testid="status-metrics-grid"
    >
      <div class="p-4" aria-label="Players online">
        <p class="text-fg-muted text-xs">Players online</p>
        <p
          data-testid="status-player-count"
          class="text-fg mt-2 font-mono text-2xl font-semibold tabular-nums"
        >
          {livePlayerCount !== null ? formatAmount(livePlayerCount) : formatAmount(s.num_players)}
        </p>
        <p class="text-fg-muted mt-1 text-xs">
          {players.state === 'ok' ? 'Live server roster' : 'Latest telemetry sample'}
        </p>
      </div>

      <div class="p-4" aria-label="Server FPS">
        <div class="flex items-center justify-between gap-2">
          <p class="text-fg-muted text-xs">Server FPS</p>
          <StatusBadge tone={fpsState.tone} label={fpsState.label} />
        </div>
        <p
          data-testid="status-fps"
          class="text-fg mt-2 font-mono text-2xl font-semibold tabular-nums"
        >
          {formatAmount(s.fps)} <span class="text-fg-muted text-sm font-normal">fps</span>
        </p>
        <p class="text-fg-muted mt-1 font-mono text-xs tabular-nums">Target ≥ 22 fps</p>
      </div>

      <div class="p-4" aria-label="Memory usage">
        <p class="text-fg-muted text-xs">Host memory</p>
        <p
          data-testid="status-memory"
          class="text-fg mt-2 font-mono text-2xl font-semibold tabular-nums"
        >
          {formatBytes(s.used_memory)}
        </p>
        <p class="text-fg-muted mt-1 text-xs">System memory in use</p>
      </div>

      <div class="p-4" aria-label="File descriptors">
        <div class="flex items-center justify-between gap-2">
          <p class="text-fg-muted text-xs">Max FD</p>
          <StatusBadge tone={fdState.tone} label={fdState.label} />
        </div>
        <p
          data-testid="status-fd"
          class="text-fg mt-2 font-mono text-2xl font-semibold tabular-nums"
        >
          {s.fd_max_num !== null ? `${s.fd_max_num} / ${FD_SETSIZE}` : '—'}
        </p>
        <p class="text-fg-muted mt-1 font-mono text-xs tabular-nums">
          {s.fd_total !== null
            ? `${formatAmount(s.fd_total)} total open FDs`
            : 'FD monitor inactive'}
        </p>
      </div>
    </div>
  {:else if latestStatus.state === 'empty'}
    <Card label="Latest server status">
      <EmptyState
        testid="status-latest-empty"
        message="No server status telemetry samples recorded yet."
      />
    </Card>
  {:else}
    <FetchError state="error" status={latestStatus.status} resource="server status" />
  {/if}

  <!-- History Charts -->
  <div class="grid gap-6 lg:grid-cols-2">
    <Card title={`Player Count (${activeHours}h)`} testid="status-players-chart-card">
      {#if activeHistory.state === 'ok'}
        <div class="mt-3">
          <LineChart
            points={playerSeries}
            title={`Players online over last ${activeHours} hours`}
            description="Historical player count sampled from server telemetry."
          />
        </div>
      {:else if activeHistory.state === 'error'}
        <div class="mt-3">
          <FetchError state="error" status={activeHistory.status} resource="player count history" />
        </div>
      {/if}
    </Card>

    <Card title={`Server FPS (${activeHours}h)`} testid="status-fps-chart-card">
      {#if activeHistory.state === 'ok'}
        <div class="mt-3">
          <LineChart
            points={fpsSeries}
            title={`Server FPS over last ${activeHours} hours`}
            description="Historical server tick rate sampled from server telemetry."
          />
        </div>
      {:else if activeHistory.state === 'error'}
        <div class="mt-3">
          <FetchError state="error" status={activeHistory.status} resource="FPS history" />
        </div>
      {/if}
    </Card>
  </div>

  <!-- Online Player Roster & World State -->
  <div class="grid gap-6 lg:grid-cols-12">
    <Card title="Online Player Roster" testid="status-roster-card" className="lg:col-span-7">
      {#if players.state === 'ok'}
        <div class="mt-3 flex flex-wrap items-center justify-between gap-2">
          <input
            type="search"
            aria-label="Filter online players"
            data-testid="status-roster-search"
            bind:value={playerQuery}
            placeholder="Filter by player name or Steam ID..."
            class="input-field placeholder:text-fg-muted w-full max-w-xs text-sm"
          />
          <span class="text-fg-muted font-mono text-xs tabular-nums">
            {filteredPlayers.length} / {players.data.length} online
          </span>
        </div>

        {#if filteredPlayers.length === 0}
          <div class="mt-4">
            <EmptyState
              testid="status-roster-empty"
              message={players.data.length === 0
                ? 'No players are currently online.'
                : 'No online players match your filter.'}
            />
          </div>
        {:else}
          <div class="mt-4">
            <Table caption="Online players" testid="status-roster-table">
              <thead>
                <tr>
                  <th scope="col">Player</th>
                  <th scope="col">Steam ID</th>
                </tr>
              </thead>
              <tbody>
                {#each filteredPlayers as player (player.unique_id)}
                  <tr>
                    <td class="text-fg font-medium">{player.name}</td>
                    <td class="text-fg-muted font-mono text-xs tabular-nums">{player.unique_id}</td>
                  </tr>
                {/each}
              </tbody>
            </Table>
          </div>
        {/if}
      {:else if players.state === 'error'}
        <div class="mt-3">
          <FetchError state="error" status={players.status} resource="online player roster" />
        </div>
      {/if}
    </Card>

    <Card title="World & Event State" testid="status-events-card" className="lg:col-span-5">
      <div class="mt-3 space-y-4">
        {#if liveEvents.length > 0}
          <div class="space-y-2">
            <p class="text-fg-muted text-xs font-medium">Active race events</p>
            <ul class="divide-rule border-rule divide-y border-t border-b">
              {#each liveEvents as ev (ev.id)}
                <li class="flex items-center justify-between gap-2 py-2.5 text-sm">
                  <a href={`/events/${ev.id}`} class="text-accent font-medium hover:underline">
                    {ev.name}
                  </a>
                  <StatusBadge tone="info" label={ev.state_label} />
                </li>
              {/each}
            </ul>
          </div>
        {/if}

        <div class="space-y-2">
          <p class="text-fg-muted text-xs font-medium">Live telemetry events</p>
          {#if activeEvents.state === 'ok'}
            {#if activeEvents.data.length === 0}
              <EmptyState
                testid="status-events-empty"
                message="No active world events reported right now."
              />
            {:else}
              <ul class="divide-rule border-rule divide-y border-t border-b">
                {#each activeEvents.data as ev, idx (ev.event_guid ?? idx)}
                  <li class="py-2.5 text-sm">
                    <p class="text-fg font-medium">
                      {ev.name || ev.race_setup?.name || 'Active World Event'}
                    </p>
                    {#if Array.isArray(ev.participants)}
                      <p class="text-fg-muted font-mono text-xs tabular-nums">
                        {ev.participants.length} participant{ev.participants.length === 1
                          ? ''
                          : 's'}
                      </p>
                    {/if}
                  </li>
                {/each}
              </ul>
            {/if}
          {:else if activeEvents.state === 'error'}
            <FetchError state="error" status={activeEvents.status} resource="active world events" />
          {/if}
        </div>
      </div>
    </Card>
  </div>

  <!-- Recent Telemetry Samples Table -->
  {#if activeHistory.state === 'ok' && activeHistory.data.length > 0}
    <Card title="Recent Telemetry Samples" testid="status-history-table-card">
      <div class="mt-4">
        <Table caption="Recent server telemetry samples" testid="status-history-table">
          <thead>
            <tr>
              <th scope="col">Time (BKK)</th>
              <th scope="col">Players</th>
              <th scope="col">FPS</th>
              <th scope="col">Memory</th>
              <th scope="col">Max FD</th>
            </tr>
          </thead>
          <tbody>
            {#each activeHistory.data.slice(0, 15) as row (row.timestamp)}
              <tr>
                <td class="text-fg-secondary font-mono tabular-nums"
                  >{formatStatusTime(row.timestamp)}</td
                >
                <td class="font-mono tabular-nums">{formatAmount(row.num_players)}</td>
                <td class="font-mono tabular-nums">{formatAmount(row.fps)}</td>
                <td class="font-mono tabular-nums">{formatBytes(row.used_memory)}</td>
                <td class="font-mono tabular-nums">
                  {row.fd_max_num !== null ? `${row.fd_max_num}/${FD_SETSIZE}` : '—'}
                </td>
              </tr>
            {/each}
          </tbody>
        </Table>
      </div>
    </Card>
  {/if}
</div>
