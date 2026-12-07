<script lang="ts">
  import type { EventResultRow } from '$lib/api/types/events';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import Table from '$lib/components/ui/Table.svelte';
  import { formatGapMs, formatRaceTime } from './eventFormat';

  let {
    results,
    eventState = 3,
    emptyMessage = 'No participants recorded for this event yet.',
    showAttempts = false,
    showPoints = false,
    showRunLink = false,
  }: {
    results: readonly EventResultRow[];
    eventState?: number;
    emptyMessage?: string;
    showAttempts?: boolean;
    showPoints?: boolean;
    showRunLink?: boolean;
  } = $props();
</script>

{#if results.length === 0}
  <EmptyState testid="event-results-empty" message={emptyMessage} />
{:else}
  <Table caption="Event standings and race results" testid="event-results-table">
    <thead>
      <tr>
        <th scope="col">Pos</th>
        <th scope="col">Driver</th>
        <th scope="col">Vehicle</th>
        {#if showAttempts}
          <th scope="col">Runs</th>
        {/if}
        <th scope="col">Laps</th>
        <th scope="col">Total Time</th>
        <th scope="col">Best Lap</th>
        <th scope="col">Gap</th>
        {#if showPoints}
          <th scope="col">Points</th>
        {/if}
        {#if showRunLink}
          <th scope="col">Best Run</th>
        {/if}
        <th scope="col">Status</th>
      </tr>
    </thead>
    <tbody>
      {#each results as row (row.participant_id)}
        <tr data-testid="event-result-row">
          <td class="text-fg-secondary font-mono font-semibold tabular-nums">#{row.position}</td>
          <td>
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="text-fg font-medium">{row.character_name}</span>
              {#if row.team}
                <span class="badge font-mono text-[11px]">
                  [{row.team.tag}]
                </span>
              {/if}
            </div>
          </td>
          <td class="text-fg-secondary">{row.vehicle_name ?? row.vehicle_key ?? '—'}</td>
          {#if showAttempts}
            <td class="text-fg-secondary font-mono tabular-nums">
              {row.runs_count ?? row.attempts_count ?? 1}
            </td>
          {/if}
          <td class="text-fg-secondary font-mono tabular-nums">{row.laps}</td>
          <td class="text-fg font-mono font-medium tabular-nums">
            {formatRaceTime(row.total_time ?? row.net_time)}
          </td>
          <td class="text-fg-secondary font-mono tabular-nums">
            {formatRaceTime(row.best_lap ?? row.best_lap_time)}
          </td>
          <td class="text-fg-muted font-mono tabular-nums">
            {formatGapMs(row.gap_ms, row.position)}
          </td>
          {#if showPoints}
            <td class="text-accent font-mono font-semibold tabular-nums">
              {row.points ?? '—'}
            </td>
          {/if}
          {#if showRunLink}
            <td class="text-xs">
              {#if row.game_event_id}
                <a
                  href={`/events/${row.game_event_id}`}
                  class="text-accent hover:text-accent-hover hover:underline"
                >
                  {row.game_event_name ?? `Run #${row.game_event_id}`}
                </a>
              {:else}
                <span class="text-fg-muted">—</span>
              {/if}
            </td>
          {/if}
          <td>
            <div class="flex flex-wrap gap-1">
              {#if row.disqualified}
                <StatusBadge tone="danger" label="DQ" />
              {:else if row.dnf}
                <StatusBadge tone="warn" label="DNF" />
              {:else if row.finished}
                <StatusBadge tone="ok" label="Finished" />
              {:else if eventState < 3}
                <StatusBadge tone="info" label="Racing" />
              {:else}
                <StatusBadge tone="warn" label="DNF" />
              {/if}
              {#if row.wrong_engine}
                <StatusBadge tone="danger" label="Wrong Engine" />
              {/if}
              {#if row.wrong_vehicle}
                <StatusBadge tone="danger" label="Wrong Vehicle" />
              {/if}
            </div>
          </td>
        </tr>
      {/each}
    </tbody>
  </Table>
{/if}
