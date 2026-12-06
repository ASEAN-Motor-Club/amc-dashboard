<script lang="ts">
  import { enhance } from '$app/forms';
  import type { SubmitFunction } from '@sveltejs/kit';
  import Card from '$lib/components/ui/Card.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import Table from '$lib/components/ui/Table.svelte';
  import { formatAmount, formatDate } from '$lib/format';
  import type { GovOverviewResponse, UbiToggleResponse } from './types';

  interface UbiFormState {
    action?: string;
    error?: string;
    ubiResult?: UbiToggleResponse;
  }

  let {
    overview,
    form = null,
  }: {
    overview: GovOverviewResponse | null;
    form?: UbiFormState | null;
  } = $props();

  let toggling = $state(false);

  const onToggleSubmit: SubmitFunction = () => {
    toggling = true;
    return async ({ update }) => {
      try {
        await update();
      } finally {
        toggling = false;
      }
    };
  };

  const levelScale = $derived(
    overview?.driver_level
      ? Math.min(1, (overview.driver_level * overview.ubi_multiplier) / 400)
      : 0,
  );
</script>

<div class="space-y-6">
  {#if !overview}
    <EmptyState
      testid="ubi-unavailable"
      message="UBI and payout estimate details are not available yet."
    />
  {:else}
    <Card label="UBI opt-in status" testid="ubi-status-card">
      <div class="flex flex-wrap items-start justify-between gap-4">
        <div class="space-y-2">
          <p class="text-xs tracking-wide text-slate-400 uppercase">UBI &amp; Subsidies</p>
          <div class="flex flex-wrap items-center gap-2.5">
            <h2 class="text-lg font-medium">
              {overview.reject_ubi ? 'Opted out of UBI & subsidies' : 'Receiving UBI & subsidies'}
            </h2>
            <StatusBadge
              testid="ubi-opt-badge"
              tone={overview.reject_ubi ? 'warn' : 'ok'}
              label={overview.reject_ubi ? 'Opted out' : 'Enrolled'}
            />
            <StatusBadge
              testid="ubi-pool-badge"
              tone={overview.ubi_active ? 'ok' : 'danger'}
              label={overview.ubi_active ? 'UBI Active' : 'UBI Paused'}
            />
          </div>
          <p class="text-sm text-slate-400">
            {#if overview.ubi_active}
              Treasury balance ({formatAmount(overview.treasury_balance)}) is above the
              {formatAmount(overview.treasury_floor)} floor. Grants pay every 20 minutes while online.
            {:else}
              UBI payouts are paused while the Treasury ({formatAmount(overview.treasury_balance)})
              is at or below the {formatAmount(overview.treasury_floor)} floor.
            {/if}
          </p>
        </div>

        <form method="post" action="?/toggleUbi" use:enhance={onToggleSubmit}>
          <input type="hidden" name="reject_ubi" value={overview.reject_ubi ? 'false' : 'true'} />
          <button
            type="submit"
            data-testid="ubi-toggle-button"
            disabled={!overview.character_guid || toggling}
            class="rounded-md border border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-100 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {#if toggling}
              Updating…
            {:else if overview.reject_ubi}
              Opt back in to UBI
            {:else}
              Opt out of UBI
            {/if}
          </button>
        </form>
      </div>

      {#if form?.action === 'toggleUbi'}
        {#if form.ubiResult}
          <p
            data-testid="ubi-toggle-result"
            role="status"
            class="mt-4 rounded-md border border-emerald-900 bg-emerald-950/40 px-3 py-2 text-sm text-emerald-200"
          >
            {form.ubiResult.reject_ubi
              ? 'Opted out: you will no longer receive UBI or cargo subsidies.'
              : 'Opted in: you will receive UBI payouts and cargo subsidies.'}
          </p>
        {:else if form.error}
          <p
            data-testid="ubi-toggle-error"
            role="alert"
            class="mt-4 rounded-md border border-rose-900 bg-rose-950/40 px-3 py-2 text-sm text-rose-200"
          >
            Could not update UBI preference ({form.error}).
          </p>
        {/if}
      {/if}
    </Card>

    <Card title="20-minute grant estimate breakdown" testid="ubi-calculator-card">
      <div class="mt-4 grid gap-4 sm:grid-cols-2">
        <div class="rounded-lg border border-slate-800 bg-slate-950/60 p-4">
          <p class="text-xs tracking-wide text-slate-400 uppercase">Estimated Active Tick (20m)</p>
          <p data-testid="ubi-active-estimate" class="mt-1 text-2xl font-semibold tabular-nums">
            {formatAmount(overview.estimated_active_payout)}
          </p>
          <p class="mt-1 text-xs text-slate-400">Base active grant: 6,000 / 20m (18,000/hr)</p>
        </div>
        <div class="rounded-lg border border-slate-800 bg-slate-950/60 p-4">
          <p class="text-xs tracking-wide text-slate-400 uppercase">Estimated AFK Tick (20m)</p>
          <p data-testid="ubi-afk-estimate" class="mt-1 text-2xl font-semibold tabular-nums">
            {formatAmount(overview.estimated_afk_payout)}
          </p>
          <p class="mt-1 text-xs text-slate-400">Base AFK grant: 2,000 / 20m (6,000/hr)</p>
        </div>
      </div>

      <dl class="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
        <div class="rounded-md border border-slate-800/80 px-3 py-2">
          <dt class="text-xs text-slate-400">Treasury Floor Check</dt>
          <dd class="mt-0.5 font-medium tabular-nums">
            {overview.ubi_active ? 'Active (> 5,000,000)' : 'Paused (≤ 5,000,000)'}
          </dd>
        </div>
        <div class="rounded-md border border-slate-800/80 px-3 py-2">
          <dt class="text-xs text-slate-400">Driver Level Scale</dt>
          <dd class="mt-0.5 font-medium tabular-nums">
            {overview.driver_level ?? 0} / 400 ({(levelScale * 100).toFixed(1)}%)
          </dd>
        </div>
        <div class="rounded-md border border-slate-800/80 px-3 py-2">
          <dt class="text-xs text-slate-400">Treasury Scale</dt>
          <dd class="mt-0.5 font-medium tabular-nums">×{overview.ubi_scale.toFixed(2)}</dd>
        </div>
        <div class="rounded-md border border-slate-800/80 px-3 py-2">
          <dt class="text-xs text-slate-400">Activity Scale</dt>
          <dd class="mt-0.5 font-medium tabular-nums">×{overview.activity_scale.toFixed(2)}</dd>
        </div>
        <div class="rounded-md border border-slate-800/80 px-3 py-2">
          <dt class="text-xs text-slate-400">Salary Multiplier</dt>
          <dd class="mt-0.5 font-medium tabular-nums">
            ×{overview.salary_multiplier.toFixed(1)}
            {#if overview.is_police_on_duty}
              <span class="text-xs text-sky-300">(On-duty Police)</span>
            {:else if overview.is_gov_employee}
              <span class="text-xs text-emerald-300">(Gov Employee)</span>
            {:else}
              <span class="text-xs text-slate-400">(Standard UBI)</span>
            {/if}
          </dd>
        </div>
        <div class="rounded-md border border-slate-800/80 px-3 py-2">
          <dt class="text-xs text-slate-400">Server 30d UBI &amp; Salary Outlay</dt>
          <dd class="mt-0.5 font-medium tabular-nums">{formatAmount(overview.ubi_30d_total)}</dd>
        </div>
      </dl>
    </Card>

    <Card title="Recent UBI &amp; Gov Salary payouts" testid="ubi-payouts-card">
      {#if overview.ubi_payouts.length === 0}
        <EmptyState testid="ubi-payouts-empty" message="No recent UBI or salary ledger entries." />
      {:else}
        <div class="mt-4">
          <Table
            caption="Recent UBI, government salary, and police salary disbursements"
            testid="ubi-payouts-table"
          >
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Type</th>
                <th scope="col">Amount</th>
              </tr>
            </thead>
            <tbody>
              {#each overview.ubi_payouts as entry (entry.id)}
                <tr data-testid="ubi-payout-row">
                  <td>{formatDate(entry.created_at || entry.date, true)}</td>
                  <td>{entry.description}</td>
                  <td class="tabular-nums">{formatAmount(entry.amount)}</td>
                </tr>
              {/each}
            </tbody>
          </Table>
        </div>
      {/if}
    </Card>
  {/if}
</div>
