<script lang="ts">
  import { formatAmount, formatDate, progressPercent } from '$lib/format';
  import type { ActiveJobOut, HistoryJobOut } from '$lib/types';
  import Table from '$lib/components/ui/Table.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';

  let { active, history }: { active: ActiveJobOut[]; history: HistoryJobOut[] } = $props();
</script>

<section aria-label="Active jobs" class="space-y-4">
  <h2 class="text-lg font-semibold">Active jobs (server-wide)</h2>
  {#if active.length === 0}
    <EmptyState testid="jobs-empty" message="No active jobs." />
  {:else}
    {#each active as job (job.id)}
      <article data-testid="active-job" class="card">
        <div class="flex items-baseline justify-between gap-3">
          <h3 class="font-medium">{job.name ?? `Job ${job.id}`}</h3>
          <span class="text-xs text-slate-400">×{job.bonus_multiplier} bonus</span>
        </div>
        <div class="mt-3 h-2 rounded bg-slate-800">
          <div
            data-testid="job-progress"
            class="h-2 rounded bg-sky-500"
            style={`width:${progressPercent(job.quantity_fulfilled, job.quantity_requested)}%`}
            role="progressbar"
            aria-valuenow={job.quantity_fulfilled}
            aria-valuemax={job.quantity_requested}
          ></div>
        </div>
        <p class="mt-2 text-sm text-slate-400">
          {formatAmount(job.quantity_fulfilled)} / {formatAmount(job.quantity_requested)} delivered ·
          {formatAmount(job.completion_bonus)} completion bonus
        </p>
      </article>
    {/each}
  {/if}
</section>

<section aria-label="Your job history" class="mt-8 space-y-4">
  <h2 class="text-lg font-semibold">Your history</h2>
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
        </tr>
      </thead>
      <tbody>
        {#each history as row (row.id)}
          <tr data-testid="history-row">
            <td>{row.name ?? `Job ${row.id}`}</td>
            <td>{formatDate(row.latest_timestamp)}</td>
            <td class="tabular-nums">{formatAmount(row.fulfilled)}</td>
            <td class="tabular-nums">{formatAmount(row.payment)}</td>
          </tr>
        {/each}
      </tbody>
    </Table>
  {/if}
</section>
