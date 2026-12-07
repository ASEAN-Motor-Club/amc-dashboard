<script lang="ts">
  import { formatAmount, formatCountdown, progressPercent } from '$lib/format';
  import type { ActiveJobOut } from '$lib/types';

  let { jobs }: { jobs: ActiveJobOut[] } = $props();
</script>

<section class="card" aria-label="Active jobs">
  <div class="flex items-baseline justify-between gap-2">
    <h2 class="card-title">Active jobs</h2>
    <a href="/jobs" class="text-accent hover:text-accent-hover text-sm">All jobs</a>
  </div>

  {#if jobs.length === 0}
    <p class="text-fg-muted mt-3 text-sm" data-testid="home-jobs-empty">
      No active jobs right now.
    </p>
  {:else}
    <ul class="mt-3 space-y-4">
      {#each jobs as job (job.id)}
        <li data-testid="home-job">
          <div class="flex items-baseline justify-between gap-2">
            <p class="text-fg truncate text-sm">
              {job.name ?? job.cargos.join(', ') ?? `Job #${job.id}`}
            </p>
            <span class="text-fg-muted shrink-0 font-mono text-xs">
              {formatCountdown(job.expired_at)}
            </span>
          </div>
          <div class="text-fg-muted mt-1.5 flex items-center gap-2 text-xs">
            <div
              class="bg-sunk h-1.5 flex-1 overflow-hidden"
              data-testid="home-job-progress"
              role="progressbar"
              aria-label="Job progress"
              aria-valuemin={0}
              aria-valuemax={job.quantity_requested}
              aria-valuenow={job.quantity_fulfilled}
            >
              <div
                class="bg-accent h-full"
                style="width: {progressPercent(job.quantity_fulfilled, job.quantity_requested)}%"
              ></div>
            </div>
            <span class="font-mono tabular-nums">
              {formatAmount(job.quantity_fulfilled)}/{formatAmount(job.quantity_requested)}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  {/if}
</section>
