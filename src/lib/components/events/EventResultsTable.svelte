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
  }: {
    results: readonly EventResultRow[];
    eventState?: number;
    emptyMessage?: string;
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
        <th scope="col">Laps</th>
        <th scope="col">Total Time</th>
        <th scope="col">Best Lap</th>
        <th scope="col">Gap</th>
        <th scope="col">Status</th>
      </tr>
    </thead>
    <tbody>
      {#each results as row (row.participant_id)}
        <tr data-testid="event-result-row">
          <td class="font-semibold text-slate-200 tabular-nums">#{row.position}</td>
          <td>
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-medium text-slate-100">{row.character_name}</span>
              {#if row.team}
                <span
                  class="rounded border border-slate-700 px-1.5 py-0.5 text-[11px] text-slate-300"
                >
                  [{row.team.tag}]
                </span>
              {/if}
            </div>
          </td>
          <td class="text-slate-300">{row.vehicle_name ?? row.vehicle_key ?? '—'}</td>
          <td class="text-slate-300 tabular-nums">{row.laps}</td>
          <td class="font-mono text-slate-100 tabular-nums">
            {formatRaceTime(row.total_time ?? row.net_time)}
          </td>
          <td class="font-mono text-slate-300 tabular-nums">
            {formatRaceTime(row.best_lap ?? row.best_lap_time)}
          </td>
          <td class="font-mono text-slate-400 tabular-nums">
            {formatGapMs(row.gap_ms, row.position)}
          </td>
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
