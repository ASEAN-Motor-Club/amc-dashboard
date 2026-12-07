<script lang="ts">
  import type { EventResultRow, FastestLapSummary } from '$lib/api/types/events';
  import Card from '$lib/components/ui/Card.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import { formatGapMs, formatRaceTime } from './eventFormat';

  let {
    results,
    fastestLap = null,
  }: {
    results: readonly EventResultRow[];
    fastestLap?: FastestLapSummary | null;
  } = $props();

  const podium = $derived(results.slice(0, 3));

  const MEDAL_STYLES: Record<number, string> = {
    1: 'border-warn',
    2: 'border-rule-strong',
    3: 'border-accent',
  };

  function placeLabel(pos: number): string {
    if (pos === 1) return '1st Place';
    if (pos === 2) return '2nd Place';
    if (pos === 3) return '3rd Place';
    return `#${pos}`;
  }
</script>

{#if podium.length > 0 || fastestLap}
  <div class="space-y-4" data-testid="event-podium">
    {#if podium.length > 0}
      <div class="grid gap-3 sm:grid-cols-3">
        {#each podium as row (row.participant_id)}
          <div
            data-testid={`podium-pos-${row.position}`}
            class="bg-panel border-l-2 p-4 {MEDAL_STYLES[row.position] ?? 'border-rule'}"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="text-fg-muted font-mono text-xs font-semibold">
                {placeLabel(row.position)}
              </span>
              {#if row.disqualified}
                <StatusBadge tone="danger" label="DQ" />
              {:else if row.dnf}
                <StatusBadge tone="warn" label="DNF" />
              {:else if row.team}
                <StatusBadge tone="info" label={`[${row.team.tag}]`} />
              {/if}
            </div>
            <p class="font-display text-fg mt-2 truncate text-base font-semibold">
              {row.character_name}
            </p>
            {#if row.vehicle_name || row.vehicle_key}
              <p class="text-fg-muted mt-0.5 truncate text-xs">
                {row.vehicle_name ?? row.vehicle_key}
              </p>
            {/if}
            <div
              class="mt-3 flex items-baseline justify-between gap-2 font-mono text-xs tabular-nums"
            >
              <span class="text-fg font-medium">
                {row.net_time !== null ? formatRaceTime(row.net_time) : `${row.laps} laps`}
              </span>
              <span class="text-fg-muted">
                {formatGapMs(row.gap_ms, row.position)}
              </span>
            </div>
          </div>
        {/each}
      </div>
    {/if}

    {#if fastestLap}
      <Card testid="fastest-lap-summary" label="Fastest lap">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <StatusBadge tone="info" label="Fastest Lap" />
            <span class="text-fg text-sm font-semibold">{fastestLap.character_name}</span>
            {#if fastestLap.vehicle_name || fastestLap.vehicle_key}
              <span class="text-fg-muted text-xs">
                ({fastestLap.vehicle_name ?? fastestLap.vehicle_key})
              </span>
            {/if}
          </div>
          <span class="text-accent font-mono text-sm font-semibold tabular-nums">
            {formatRaceTime(fastestLap.best_lap)}
          </span>
        </div>
      </Card>
    {/if}
  </div>
{/if}
