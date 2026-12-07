<script lang="ts">
  import { formatAmount, formatCountdown, formatDate, progressPercent } from '$lib/format';
  import type { ActiveJobOut, HistoryJobOut } from '$lib/types';
  import Table from '$lib/components/ui/Table.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';

  let { active, history }: { active: ActiveJobOut[]; history: HistoryJobOut[] } = $props();

  function routeSummary(sources: string[], destinations: string[]): string | null {
    if (sources.length === 0 && destinations.length === 0) return null;
    const from = sources.length > 0 ? sources.join(', ') : 'Any';
    const to = destinations.length > 0 ? destinations.join(', ') : 'Any';
    return `${from} → ${to}`;
  }
</script>

<section aria-label="Active jobs" class="space-y-4">
  <h2 class="font-display text-fg text-lg font-semibold">Active jobs (server-wide)</h2>
  {#if active.length === 0}
    <EmptyState testid="jobs-empty" message="No active jobs." />
  {:else}
    {#each active as job (job.id)}
      {@const jobTitle = job.name ?? `Job ${job.id}`}
      {@const route = routeSummary(job.source_points, job.destination_points)}
      <article data-testid="active-job" class="card">
        <div class="flex flex-wrap items-baseline justify-between gap-3">
          <h3 class="font-display text-fg font-medium">{jobTitle}</h3>
          <div
            class="text-fg-muted flex flex-wrap items-baseline gap-2 font-mono text-xs tabular-nums"
          >
            <span>×{job.bonus_multiplier} bonus</span>
            <span aria-hidden="true">·</span>
            <span>{formatCountdown(job.expired_at)}</span>
          </div>
        </div>
        {#if job.description}
          <p class="text-fg-secondary mt-1 text-sm">{job.description}</p>
        {/if}
        {#if job.cargos.length > 0 || route}
          <p class="text-fg-muted mt-1.5 text-xs">
            {#if job.cargos.length > 0}
              <span>{job.cargos.join(', ')}</span>
            {/if}
            {#if job.cargos.length > 0 && route}
              <span aria-hidden="true"> · </span>
            {/if}
            {#if route}
              <span>{route}</span>
            {/if}
          </p>
        {/if}
        <div class="bg-sunk mt-3 h-2 rounded-[2px]">
          <div
            data-testid="job-progress"
            class="bg-accent h-2 rounded-[2px]"
            style={`width:${progressPercent(job.quantity_fulfilled, job.quantity_requested)}%`}
            role="progressbar"
            aria-label={`Progress for ${jobTitle}`}
            aria-valuemin={0}
            aria-valuenow={job.quantity_fulfilled}
            aria-valuemax={job.quantity_requested}
          ></div>
        </div>
        <p class="text-fg-muted mt-2 font-mono text-sm tabular-nums">
          {formatAmount(job.quantity_fulfilled)} / {formatAmount(job.quantity_requested)} delivered ·
          {formatAmount(job.completion_bonus)} completion bonus
        </p>
      </article>
    {/each}
  {/if}
</section>

<section aria-label="Your job history" class="mt-8 space-y-4">
  <h2 class="font-display text-fg text-lg font-semibold">Your history</h2>
  {#if history.length === 0}
    <EmptyState testid="history-empty" message="No contributions yet." />
  {:else}
    <Table caption="Your job contribution history">
      <thead>
        <tr>
          <th scope="col">Job</th>
          <th scope="col">Latest</th>
          <th scope="col">Fulfilled</th>
          <th scope="col">Payment</th>
          <th scope="col">Subsidy</th>
        </tr>
      </thead>
      <tbody>
        {#each history as row (row.id)}
          <tr data-testid="history-row">
            <td>{row.name ?? `Job ${row.id}`}</td>
            <td class="text-fg-secondary font-mono tabular-nums"
              >{formatDate(row.latest_timestamp)}</td
            >
            <td class="font-mono tabular-nums">{formatAmount(row.fulfilled)}</td>
            <td class="font-mono tabular-nums">{formatAmount(row.payment)}</td>
            <td class="font-mono tabular-nums">{formatAmount(row.subsidy)}</td>
          </tr>
        {/each}
      </tbody>
    </Table>
  {/if}
</section>
