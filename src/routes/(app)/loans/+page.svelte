<script lang="ts">
  import { CREDIT_BANDS, creditBandForScore } from '$lib/components/bank/money-helpers';
  import CharacterScope from '$lib/components/CharacterScope.svelte';
  import FetchError from '$lib/components/FetchError.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import Table from '$lib/components/ui/Table.svelte';
  import {
    formatAmount,
    formatDate,
    formatPercent,
    formatSignedAmount,
    progressPercent,
  } from '$lib/format';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
</script>

<svelte:head>
  <title>Loans · AMC Player Dashboard</title>
</svelte:head>

<section class="mx-auto max-w-5xl space-y-6">
  <PageHeader
    title="Loans"
    description="Credit band, NPL repayment progress, automatic repayment rules, and loan history."
  />

  {#if data.loans.state === 'ok'}
    {@const loans = data.loans.data}
    {@const activeBand = creditBandForScore(loans.credit_score)}
    {@const availableHeadroom = Math.max(0, loans.max_loan - loans.loan_balance)}

    <CharacterScope characterGuid={loans.character_guid} characterName={loans.character_name} />

    <Card testid="loans-summary" label="Loan summary">
      <div class="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p class="text-xs tracking-wide text-slate-400 uppercase">Current Loan Balance</p>
          <p data-testid="loans-balance" class="mt-1 text-3xl font-semibold tabular-nums">
            {formatAmount(loans.loan_balance)}
          </p>
        </div>
        <StatusBadge
          tone={activeBand.tone}
          label={`Credit ${loans.credit_score} · ${loans.credit_label}`}
          testid="loans-credit-badge"
        />
      </div>

      <dl class="mt-5 grid gap-4 text-sm sm:grid-cols-3">
        <div>
          <dt class="text-slate-400">Max loan limit</dt>
          <dd data-testid="loans-max" class="mt-0.5 font-medium tabular-nums">
            {formatAmount(loans.max_loan)}
          </dd>
        </div>
        <div>
          <dt class="text-slate-400">Available headroom</dt>
          <dd data-testid="loans-headroom" class="mt-0.5 font-medium tabular-nums">
            {formatAmount(availableHeadroom)}
          </dd>
        </div>
        <div>
          <dt class="text-slate-400">Custom repayment rate</dt>
          <dd data-testid="loans-repayment-rate" class="mt-0.5 font-medium tabular-nums">
            {formatPercent(loans.repayment_rate)}
          </dd>
        </div>
        {#if loans.max_loan_reason}
          <div class="sm:col-span-3">
            <dt class="text-slate-400">Limit note</dt>
            <dd class="mt-0.5 text-slate-300">{loans.max_loan_reason}</dd>
          </div>
        {/if}
      </dl>
    </Card>

    <Card testid="loans-npl-card" label="NPL Repayment Progress">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="card-title">Payment Plan &amp; NPL Status</h2>
        {#if loans.npl}
          <StatusBadge
            tone={loans.npl.is_npl ? 'danger' : 'ok'}
            label={loans.npl.is_npl ? 'Non-Performing Loan' : 'On Track'}
            testid="loans-npl-status"
          />
        {:else}
          <StatusBadge tone="neutral" label="Below $500,000 threshold" testid="loans-npl-status" />
        {/if}
      </div>

      {#if loans.npl}
        {@const pct = progressPercent(loans.npl.repaid, loans.npl.required)}
        <div class="mt-4 space-y-2.5" data-testid="loans-npl-progress">
          <div class="flex flex-wrap items-center justify-between gap-2 text-sm tabular-nums">
            <span class="text-slate-300">
              Repaid {formatAmount(loans.npl.repaid)} of {formatAmount(loans.npl.required)} required
            </span>
            <span class="font-semibold text-slate-100">{pct}%</span>
          </div>
          <div
            class="h-3 w-full overflow-hidden rounded-full bg-slate-800"
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="NPL period repayment progress"
          >
            <div
              data-testid="loans-npl-bar"
              class="h-full rounded-full transition-all {loans.npl.is_npl
                ? 'bg-amber-500'
                : 'bg-emerald-500'}"
              style={`width: ${pct}%`}
            ></div>
          </div>
          <p class="text-xs text-slate-400">
            Evaluated over a rolling {loans.npl.period_days}-day window. Meeting your required
            repayment restores credit score and exits NPL status automatically.
          </p>
        </div>
      {:else}
        <p class="mt-3 text-sm text-slate-400">
          Non-Performing Loan (NPL) tracking activates for loan balances of $500,000 or higher.
        </p>
      {/if}
    </Card>

    <div class="grid gap-6 lg:grid-cols-2">
      <Card testid="loans-credit-bands" label="Credit Band Breakdown">
        <h2 class="card-title">Credit Band Breakdown</h2>
        <p class="mt-1 text-xs text-slate-400">
          Credit score ranges from 0 to 200 and scales your loan origination fee.
        </p>
        <ul class="mt-4 space-y-2">
          {#each CREDIT_BANDS as band (band.id)}
            {@const isCurrent = band.id === activeBand.id}
            <li
              data-testid={`credit-band-${band.id}`}
              data-active={isCurrent ? 'true' : undefined}
              class="flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm {isCurrent
                ? 'border-sky-500 bg-sky-500/10'
                : 'border-slate-800 bg-slate-950/40'}"
            >
              <div>
                <div class="flex items-center gap-2">
                  <span class="font-medium text-slate-100">{band.label}</span>
                  <span class="text-xs text-slate-400 tabular-nums">{band.rangeLabel}</span>
                </div>
                <p class="text-xs text-slate-400">{band.feeEffect}</p>
              </div>
              {#if isCurrent}
                <StatusBadge tone={band.tone} label="Current" />
              {/if}
            </li>
          {/each}
        </ul>
      </Card>

      <Card testid="loans-auto-repay-info" label="How Automatic Repayment Works">
        <h2 class="card-title">How Automatic Repayment Works</h2>
        <div class="mt-3 space-y-3 text-sm text-slate-300">
          <p>
            ASEAN Bank loans charge a one-off tiered origination fee (10% / 20% / 30% across
            borrowing tiers), adjusted by your credit score multiplier (0.5x at 200 up to 2.0x at
            0).
          </p>
          <p>
            You do not repay loans manually. Whenever you earn money in-game, the bank automatically
            deducts between <strong>50% and 100%</strong> of your earnings depending on your loan utilization
            (reaching 100% once your balance is at least 50% of your max loan limit).
          </p>
          <p>
            If you want to pay down debt faster, set a higher minimum percentage using the
            <strong>Loan repayment rate</strong> slider on the
            <a href="/bank" class="text-sky-300 underline hover:text-sky-200">Bank page</a>. The
            system uses whichever rate is higher.
          </p>
        </div>
      </Card>
    </div>

    <Card testid="loans-history-card" label="Loan history">
      <h2 class="card-title">Loan Ledger History</h2>
      <div class="mt-3">
        <Table caption="Recent loan ledger entries" testid="loans-history-table">
          <thead>
            <tr>
              <th scope="col" class="py-2 pr-4">Date</th>
              <th scope="col" class="py-2 pr-4">Journal</th>
              <th scope="col" class="py-2 pr-4">Type</th>
              <th scope="col" class="py-2 pr-4">Description</th>
              <th scope="col" class="py-2 pr-4 text-right">Debit</th>
              <th scope="col" class="py-2 pr-4 text-right">Credit</th>
              <th scope="col" class="py-2 text-right">Net Change</th>
            </tr>
          </thead>
          <tbody>
            {#each loans.history as entry (entry.id)}
              <tr data-testid="loan-history-row" class="border-t border-slate-800">
                <td class="py-2 pr-4 whitespace-nowrap text-slate-300">{formatDate(entry.date)}</td>
                <td class="py-2 pr-4 text-slate-400 tabular-nums">{entry.journal_id}</td>
                <td class="py-2 pr-4">
                  <StatusBadge
                    tone={entry.kind === 'repayment' ? 'ok' : 'info'}
                    label={entry.kind === 'repayment' ? 'Repayment' : 'Loan'}
                  />
                </td>
                <td class="py-2 pr-4">{entry.description}</td>
                <td class="py-2 pr-4 text-right tabular-nums">{formatAmount(entry.debit)}</td>
                <td class="py-2 pr-4 text-right tabular-nums">{formatAmount(entry.credit)}</td>
                <td
                  class="py-2 text-right font-medium tabular-nums {entry.amount > 0
                    ? 'text-amber-300'
                    : 'text-emerald-300'}"
                >
                  {formatSignedAmount(entry.amount)}
                </td>
              </tr>
            {/each}
          </tbody>
        </Table>
      </div>

      {#if loans.history.length === 0}
        <EmptyState testid="loans-history-empty" message="No loan ledger entries yet." />
      {/if}
    </Card>
  {:else if data.loans.state === 'error'}
    <FetchError state="error" status={data.loans.status} resource="loan data" />
  {:else}
    <FetchError state={data.loans.state} resource="loan data" />
  {/if}
</section>
