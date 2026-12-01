<script lang="ts">
  import { formatAmount, formatCountdown, progressPercent } from '$lib/format';
  import type { ActiveJobOut } from '$lib/types';

  let { jobs }: { jobs: ActiveJobOut[] } = $props();
</script>

<section class="card" aria-label="Active jobs">
  <div class="flex items-baseline justify-between gap-2">
    <h2 class="card-title">Active jobs</h2>
    <a href="/jobs" class="text-sm text-sky-300 hover:text-sky-200">All jobs</a>
  </div>

  {#if jobs.length === 0}
    <p class="mt-3 text-sm text-slate-400" data-testid="home-jobs-empty">
      No active jobs right now.
    </p>
  {:else}
    <ul class="mt-3 space-y-4">
      {#each jobs as job (job.id)}
        <li data-testid="home-job">
          <div class="flex items-baseline justify-between gap-2">
            <p class="truncate text-sm text-slate-200">
              {job.name ?? job.cargos.join(', ') ?? `Job #${job.id}`}
            </p>
            <span class="shrink-0 text-xs text-slate-400">{formatCountdown(job.expired_at)}</span>
          </div>
          <div class="mt-1.5 flex items-center gap-2 text-xs text-slate-400">
            <div
              class="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800"
              data-testid="home-job-progress"
              role="progressbar"
              aria-label="Job progress"
              aria-valuemin={0}
              aria-valuemax={job.quantity_requested}
              aria-valuenow={job.quantity_fulfilled}
            >
              <div
                class="h-full rounded-full bg-indigo-500"
                style="width: {progressPercent(job.quantity_fulfilled, job.quantity_requested)}%"
              ></div>
            </div>
            <span class="tabular-nums">
              {formatAmount(job.quantity_fulfilled)}/{formatAmount(job.quantity_requested)}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  {/if}
</section>
