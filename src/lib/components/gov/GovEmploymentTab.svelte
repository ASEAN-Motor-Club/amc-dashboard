<script lang="ts">
  import { enhance } from '$app/forms';
  import type { SubmitFunction } from '@sveltejs/kit';
  import LineChart from '$lib/components/charts/LineChart.svelte';
  import FetchError from '$lib/components/FetchError.svelte';
  import GovChart from '$lib/components/gov/GovChart.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import ConfirmModal from '$lib/components/ui/ConfirmModal.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import Table from '$lib/components/ui/Table.svelte';
  import { SERIES_DAYS } from '$lib/charts';
  import { formatAmount, formatCountdown, formatDate } from '$lib/format';
  import type { DashboardResult } from '$lib/server/api';
  import type { GovResponse, SeriesResponse } from '$lib/types';
  import type { GovActivateResponse, GovOverviewResponse } from './types';

  interface ActivateFormState {
    action?: string;
    error?: string;
    activateResult?: GovActivateResponse;
  }

  let {
    gov,
    series,
    overview = null,
    days,
    form = null,
  }: {
    gov: GovResponse;
    series: DashboardResult<SeriesResponse>;
    overview?: GovOverviewResponse | null;
    days: number;
    form?: ActivateFormState | null;
  } = $props();

  let confirmOpen = $state(false);
  let activating = $state(false);
  let activateFormEl = $state<HTMLFormElement | undefined>(undefined);

  const onActivateSubmit: SubmitFunction = () => {
    activating = true;
    return async ({ update }) => {
      try {
        await update();
        confirmOpen = false;
      } finally {
        activating = false;
      }
    };
  };

  function handleConfirmActivate(): void {
    activateFormEl?.requestSubmit();
  }
</script>

<div class="space-y-6">
  <Card label="Government status">
    <div class="flex flex-wrap items-start justify-between gap-4">
      <div>
        <p class="text-fg-muted text-xs">Status</p>
        <div class="mt-2 flex flex-wrap items-center gap-2.5">
          <p data-testid="gov-status" class="font-display text-fg text-lg font-semibold">
            {gov.is_employee ? `Employee · level ${gov.level}` : 'Not currently an employee'}
          </p>
          <StatusBadge
            tone={gov.is_employee ? 'ok' : 'neutral'}
            label={gov.is_employee ? 'Active' : 'Inactive'}
          />
          {#if overview}
            <StatusBadge
              testid="gov-rank-badge"
              tone={overview.rank !== null ? 'info' : 'neutral'}
              label={overview.rank !== null
                ? `Rank #${overview.rank} of ${overview.total_ranked}`
                : 'Unranked'}
            />
          {/if}
        </div>
        <p
          data-testid="gov-contributions"
          class="text-fg-muted mt-2 font-mono text-sm tabular-nums"
        >
          {formatAmount(gov.contributions)} lifetime contributions
        </p>
        {#if gov.is_employee && gov.until}
          <p class="text-fg-muted mt-1 text-sm">
            Role active until {formatDate(gov.until, true)} ({formatCountdown(gov.until)}).
          </p>
        {/if}
      </div>

      {#if !gov.is_employee}
        <div>
          <button
            type="button"
            data-testid="gov-activate-open"
            disabled={!gov.character_guid || activating}
            onclick={() => (confirmOpen = true)}
            class="btn-primary"
          >
            Activate 24h Gov Role
          </button>
        </div>
      {/if}
    </div>

    {#if form?.action === 'activateGov'}
      {#if form.activateResult}
        <p
          data-testid="gov-activate-result"
          role="status"
          class="border-ok bg-ok-soft text-ok mt-4 border-l-2 px-3.5 py-2.5 text-sm"
        >
          {#if form.activateResult.status === 'already_active'}
            Government Employee (GOV{form.activateResult.level}) is already active.
          {:else}
            Activated Government Employee (GOV{form.activateResult.level}) for 24 hours.
            {#if form.activateResult.tag_deferred}
              Your in-game [G{form.activateResult.level}] tag will apply automatically on next
              login.
            {/if}
          {/if}
        </p>
      {:else if form.error}
        <p data-testid="gov-activate-error" role="alert" class="state-error mt-4">
          Could not activate government role ({form.error}).
        </p>
      {/if}
    {/if}
  </Card>

  {#if !gov.is_employee}
    <p data-testid="gov-inactive" class="state-warning">
      Your government role has expired. Your contributions are preserved.
    </p>
  {/if}

  <form
    bind:this={activateFormEl}
    method="post"
    action="?/activateGov"
    use:enhance={onActivateSubmit}
    class="hidden"
  ></form>

  <ConfirmModal
    bind:open={confirmOpen}
    title="Activate 24h Government Role"
    description={`Activate Government Employee (GOV${gov.level}) for ${gov.character_name ?? 'your character'}?`}
    confirmLabel="Activate 24h role"
    tone="primary"
    busy={activating}
    onConfirm={handleConfirmActivate}
  >
    <ul class="text-fg-secondary list-disc space-y-1.5 pl-5 text-sm">
      <li>ALL your income goes directly to the Treasury for 24 hours.</li>
      <li>You will receive no job subsidies or completion bonuses.</li>
      <li>
        You will receive <span class="text-ok font-mono font-semibold">2× UBI</span> (Government Salary).
      </li>
      <li>All redirected contributions permanently count toward your GOV level.</li>
    </ul>
  </ConfirmModal>

  {#if overview}
    <Card title="Top 10 Government Employees" testid="gov-leaderboard-card">
      {#if overview.top_10.length === 0}
        <EmptyState
          testid="gov-leaderboard-empty"
          message="No government contributors ranked yet."
        />
      {:else}
        <div class="mt-4">
          <Table
            caption="Top 10 government employees by lifetime contributions"
            testid="gov-leaderboard-table"
          >
            <thead>
              <tr>
                <th scope="col">Rank</th>
                <th scope="col">Character</th>
                <th scope="col">Contributions</th>
              </tr>
            </thead>
            <tbody>
              {#each overview.top_10 as entry (entry.rank)}
                <tr data-testid="gov-leaderboard-row">
                  <td class="text-fg-secondary font-mono tabular-nums">#{entry.rank}</td>
                  <td class="text-fg font-medium">{entry.name}</td>
                  <td class="font-mono tabular-nums">{formatAmount(entry.contributions)}</td>
                </tr>
              {/each}
            </tbody>
          </Table>
        </div>
      {/if}
    </Card>
  {/if}

  {#if series.state === 'ok'}
    <Card testid="gov-series-chart" label="Gov contribution series">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 class="card-title">Contributions over {days} days</h2>
        <nav aria-label="Gov series window" class="flex flex-wrap gap-2">
          {#each SERIES_DAYS as option (option)}
            <a
              href={`/gov?days=${option}`}
              data-testid={`gov-series-${option}`}
              aria-current={option === days ? 'page' : undefined}
              class="rounded-[2px] border px-2.5 py-1 text-xs font-medium transition {option ===
              days
                ? 'border-accent bg-accent-soft text-accent'
                : 'border-rule bg-panel text-fg-secondary hover:bg-hover hover:text-fg'}"
            >
              {option} days
            </a>
          {/each}
        </nav>
      </div>
      <div class="mt-4">
        <LineChart
          points={series.data.points}
          title={`Gov contributions · ${days} days`}
          description="Daily government contributions over the selected window"
        />
      </div>
    </Card>
  {:else}
    <FetchError
      state={series.state === 'error' ? 'error' : series.state}
      resource="gov series"
      status={series.state === 'error' ? series.status : undefined}
    />
  {/if}

  <Card title="Monthly contributions">
    <div class="mt-4"><GovChart monthly={gov.monthly} /></div>
    {#if gov.monthly.length === 0}
      <EmptyState testid="gov-month-empty" message="No monthly contributions recorded yet." />
    {:else}
      <div class="mt-4">
        <Table caption="Monthly government contributions" testid="gov-month-table">
          <thead>
            <tr>
              <th scope="col">Month</th>
              <th scope="col">Contribution</th>
            </tr>
          </thead>
          <tbody>
            {#each gov.monthly as month (month.month)}
              <tr data-testid="gov-month-row">
                <td class="font-mono tabular-nums">{month.month}</td>
                <td class="font-mono tabular-nums">{formatAmount(month.contribution)}</td>
              </tr>
            {/each}
          </tbody>
        </Table>
      </div>
    {/if}
  </Card>

  <Card title="Recent events">
    {#if gov.recent.length === 0}
      <EmptyState testid="gov-recent-empty" message="No recent contribution events." />
    {:else}
      <div class="divide-rule divide-y">
        {#each gov.recent as event, index (`${event.timestamp}:${index}`)}
          <p
            data-testid="gov-event"
            class="text-fg-secondary flex items-center justify-between gap-4 py-2 text-sm"
          >
            <span>{formatDate(event.timestamp, true)}</span>
            <span class="text-fg font-mono font-medium tabular-nums">
              {formatAmount(event.contribution)}
            </span>
          </p>
        {/each}
      </div>
    {/if}
  </Card>
</div>
