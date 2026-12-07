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
          <p class="text-fg-muted text-xs">UBI &amp; subsidies</p>
          <div class="flex flex-wrap items-center gap-2.5">
            <h2 class="font-display text-fg text-lg font-semibold">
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
          <p class="text-fg-muted text-sm">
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
            class="btn-secondary"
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
            class="border-ok bg-ok-soft text-ok mt-4 border-l-2 px-3.5 py-2.5 text-sm"
          >
            {form.ubiResult.reject_ubi
              ? 'Opted out: you will no longer receive UBI or cargo subsidies.'
              : 'Opted in: you will receive UBI payouts and cargo subsidies.'}
          </p>
        {:else if form.error}
          <p data-testid="ubi-toggle-error" role="alert" class="state-error mt-4">
            Could not update UBI preference ({form.error}).
          </p>
        {/if}
      {/if}
    </Card>

    <Card title="20-minute grant estimate breakdown" testid="ubi-calculator-card">
      <div class="metric-strip divide-rule mt-4 divide-y sm:grid-cols-2 sm:divide-x sm:divide-y-0">
        <div class="p-4">
          <p class="text-fg-muted text-xs">Estimated active tick (20m)</p>
          <p
            data-testid="ubi-active-estimate"
            class="text-fg mt-1 font-mono text-2xl font-semibold tabular-nums"
          >
            {formatAmount(overview.estimated_active_payout)}
          </p>
          <p class="text-fg-muted mt-1 text-xs">Base active grant: 6,000 / 20m (18,000/hr)</p>
        </div>
        <div class="p-4">
          <p class="text-fg-muted text-xs">Estimated AFK tick (20m)</p>
          <p
            data-testid="ubi-afk-estimate"
            class="text-fg mt-1 font-mono text-2xl font-semibold tabular-nums"
          >
            {formatAmount(overview.estimated_afk_payout)}
          </p>
          <p class="text-fg-muted mt-1 text-xs">Base AFK grant: 2,000 / 20m (6,000/hr)</p>
        </div>
      </div>

      <dl class="mt-4 grid gap-x-6 gap-y-3 pt-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
        <div class="border-rule border-l-2 py-0.5 pl-3">
          <dt class="text-fg-muted text-xs">Treasury floor check</dt>
          <dd class="text-fg mt-0.5 font-mono font-medium tabular-nums">
            {overview.ubi_active ? 'Active (> 5,000,000)' : 'Paused (≤ 5,000,000)'}
          </dd>
        </div>
        <div class="border-rule border-l-2 py-0.5 pl-3">
          <dt class="text-fg-muted text-xs">Driver level scale</dt>
          <dd class="text-fg mt-0.5 font-mono font-medium tabular-nums">
            {overview.driver_level ?? 0} / 400 ({(levelScale * 100).toFixed(1)}%)
          </dd>
        </div>
        <div class="border-rule border-l-2 py-0.5 pl-3">
          <dt class="text-fg-muted text-xs">Treasury scale</dt>
          <dd class="text-fg mt-0.5 font-mono font-medium tabular-nums">
            ×{overview.ubi_scale.toFixed(2)}
          </dd>
        </div>
        <div class="border-rule border-l-2 py-0.5 pl-3">
          <dt class="text-fg-muted text-xs">Activity scale</dt>
          <dd class="text-fg mt-0.5 font-mono font-medium tabular-nums">
            ×{overview.activity_scale.toFixed(2)}
          </dd>
        </div>
        <div class="border-rule border-l-2 py-0.5 pl-3">
          <dt class="text-fg-muted text-xs">Salary multiplier</dt>
          <dd class="text-fg mt-0.5 font-mono font-medium tabular-nums">
            ×{overview.salary_multiplier.toFixed(1)}
            {#if overview.is_police_on_duty}
              <span class="text-info font-sans text-xs">(On-duty Police)</span>
            {:else if overview.is_gov_employee}
              <span class="text-ok font-sans text-xs">(Gov Employee)</span>
            {:else}
              <span class="text-fg-muted font-sans text-xs">(Standard UBI)</span>
            {/if}
          </dd>
        </div>
        <div class="border-rule border-l-2 py-0.5 pl-3">
          <dt class="text-fg-muted text-xs">Server 30d UBI &amp; salary outlay</dt>
          <dd class="text-fg mt-0.5 font-mono font-medium tabular-nums">
            {formatAmount(overview.ubi_30d_total)}
          </dd>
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
                  <td class="text-fg-secondary font-mono tabular-nums"
                    >{formatDate(entry.created_at || entry.date, true)}</td
                  >
                  <td>{entry.description}</td>
                  <td class="font-mono tabular-nums">{formatAmount(entry.amount)}</td>
                </tr>
              {/each}
            </tbody>
          </Table>
        </div>
      {/if}
    </Card>
  {/if}
</div>
