<script lang="ts">
  import LineChart from '$lib/components/charts/LineChart.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import Table from '$lib/components/ui/Table.svelte';
  import { formatAmount, formatDate, formatSignedAmount } from '$lib/format';
  import type { SeriesPoint } from '$lib/types';
  import type { GovTreasuryResponse } from './types';

  let {
    treasury,
    targetDate = null,
  }: {
    treasury: GovTreasuryResponse | null;
    targetDate?: string | null;
  } = $props();

  const incomeRows = $derived(
    treasury
      ? Object.entries(treasury.income.breakdown)
          .map(([key, item]) => ({ key, ...item }))
          .sort((a, b) => b.amount - a.amount)
      : [],
  );

  const expenseRows = $derived(
    treasury
      ? Object.entries(treasury.expenses.breakdown)
          .map(([key, item]) => ({ key, ...item }))
          .sort((a, b) => b.amount - a.amount)
      : [],
  );

  const balanceTrendPoints: SeriesPoint[] = $derived(
    treasury?.trend.labels.map((label, index) => ({
      date: label,
      value: String(treasury.trend.treasury_balance[index] ?? 0),
    })) ?? [],
  );

  const surplusTrendPoints: SeriesPoint[] = $derived(
    treasury?.trend.labels.map((label, index) => ({
      date: label,
      value: String(treasury.trend.surplus[index] ?? 0),
    })) ?? [],
  );
</script>

<div class="space-y-6">
  {#if !treasury}
    <EmptyState
      testid="treasury-unavailable"
      message="Treasury breakdown data is not available right now."
    />
  {:else}
    <div class="metric-strip divide-rule divide-y sm:grid-cols-3 sm:divide-x sm:divide-y-0">
      <section aria-label="Operating Treasury" data-testid="treasury-operating-card" class="p-4">
        <p class="text-fg-muted text-xs">Operating treasury</p>
        <p
          data-testid="treasury-balance"
          class="text-fg mt-2 font-mono text-2xl font-semibold tabular-nums"
        >
          {formatAmount(treasury.treasury_balance)}
        </p>
        <p class="text-fg-muted mt-1 font-mono text-xs tabular-nums">
          NIRC dividend: {formatAmount(treasury.nirc_amount)}
        </p>
      </section>

      <section aria-label="Sovereign Reserves" data-testid="treasury-reserves-card" class="p-4">
        <p class="text-fg-muted text-xs">Sovereign reserves</p>
        <p
          data-testid="reserves-balance"
          class="text-fg mt-2 font-mono text-2xl font-semibold tabular-nums"
        >
          {formatAmount(treasury.reserves_balance)}
        </p>
        <p class="text-fg-muted mt-1 font-mono text-xs tabular-nums">
          Wealth tax collected: {formatAmount(treasury.wealth_tax_collected)}
        </p>
      </section>

      <section
        aria-label="Daily Surplus or Deficit"
        data-testid="treasury-surplus-card"
        class="p-4"
      >
        <div class="flex items-center justify-between gap-2">
          <p class="text-fg-muted text-xs">Daily surplus / deficit</p>
          <StatusBadge
            tone={treasury.surplus >= 0 ? 'ok' : 'danger'}
            label={treasury.surplus >= 0 ? 'Surplus' : 'Deficit'}
          />
        </div>
        <p
          data-testid="treasury-surplus"
          class="mt-2 font-mono text-2xl font-semibold tabular-nums {treasury.surplus >= 0
            ? 'text-ok'
            : 'text-danger'}"
        >
          {formatSignedAmount(treasury.surplus)}
        </p>
        <p class="text-fg-muted mt-1 font-mono text-xs tabular-nums">
          In {formatAmount(treasury.total_income)} · Out {formatAmount(treasury.total_expenses)}
        </p>
      </section>
    </div>

    <Card label="Treasury report date selector" testid="treasury-date-card">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <h2 class="card-title mb-0">Report for {formatDate(treasury.date_end)}</h2>
            <StatusBadge
              tone={treasury.is_snapshot ? 'info' : 'neutral'}
              label={treasury.is_snapshot ? 'Archived snapshot' : 'Live ledger'}
            />
          </div>
          <p class="text-fg-muted mt-1 text-xs">
            Select a historical day to inspect archived treasury snapshots.
          </p>
        </div>

        <form method="get" action="/gov" class="flex flex-wrap items-center gap-2">
          <input type="hidden" name="tab" value="treasury" />
          <label for="treasury-target-date" class="sr-only">Report date</label>
          <input
            id="treasury-target-date"
            name="target_date"
            type="date"
            value={targetDate ?? treasury.date_end}
            class="input-field font-mono text-xs tabular-nums"
          />
          <button type="submit" data-testid="treasury-date-submit" class="btn-secondary text-xs">
            Load date
          </button>
          {#if targetDate}
            <a href="/gov?tab=treasury" class="btn-secondary text-xs"> Latest </a>
          {/if}
        </form>
      </div>

      {#if treasury.archive.length > 0}
        <nav aria-label="Archived snapshot dates" class="mt-3 flex flex-wrap gap-1.5">
          {#each treasury.archive.slice(0, 7) as snap (snap.date)}
            {@const active = snap.date === treasury.date_end}
            <a
              href={`/gov?tab=treasury&target_date=${encodeURIComponent(snap.date)}`}
              aria-current={active ? 'page' : undefined}
              class="rounded-[2px] border px-2 py-1 font-mono text-xs tabular-nums transition {active
                ? 'border-accent bg-accent-soft text-accent'
                : 'border-rule bg-panel text-fg-muted hover:bg-hover hover:text-fg'}"
            >
              {snap.date}
            </a>
          {/each}
        </nav>
      {/if}
    </Card>

    <div class="grid gap-6 lg:grid-cols-2">
      <Card title={`Income (${formatAmount(treasury.income.total)})`} testid="treasury-income-card">
        {#if incomeRows.length === 0}
          <EmptyState
            testid="treasury-income-empty"
            message="No treasury income recorded for this date."
          />
        {:else}
          <div class="mt-4">
            <Table caption="Treasury income breakdown by category" testid="treasury-income-table">
              <thead>
                <tr>
                  <th scope="col">Source</th>
                  <th scope="col">Amount</th>
                </tr>
              </thead>
              <tbody>
                {#each incomeRows as row (row.key)}
                  <tr data-testid="treasury-income-row">
                    <td>{row.emoji} {row.label}</td>
                    <td class="font-mono tabular-nums">{formatAmount(row.amount)}</td>
                  </tr>
                {/each}
              </tbody>
            </Table>
          </div>
        {/if}
      </Card>

      <Card
        title={`Expenses (${formatAmount(treasury.expenses.total)})`}
        testid="treasury-expenses-card"
      >
        {#if expenseRows.length === 0}
          <EmptyState
            testid="treasury-expenses-empty"
            message="No treasury expenses recorded for this date."
          />
        {:else}
          <div class="mt-4">
            <Table
              caption="Treasury expenses breakdown by category"
              testid="treasury-expenses-table"
            >
              <thead>
                <tr>
                  <th scope="col">Category</th>
                  <th scope="col">Amount</th>
                </tr>
              </thead>
              <tbody>
                {#each expenseRows as row (row.key)}
                  <tr data-testid="treasury-expense-row">
                    <td>{row.emoji} {row.label}</td>
                    <td class="font-mono tabular-nums">{formatAmount(row.amount)}</td>
                  </tr>
                {/each}
              </tbody>
            </Table>
          </div>
        {/if}
      </Card>
    </div>

    <div class="grid gap-6 lg:grid-cols-2">
      <Card title="7-day Operating Treasury trend" testid="treasury-balance-trend-card">
        <div class="mt-4">
          <LineChart
            points={balanceTrendPoints}
            title="Operating Treasury · 7 days"
            description="End-of-day Operating Treasury balance over the last 7 days"
          />
        </div>
      </Card>

      <Card title="7-day Daily Surplus trend" testid="treasury-surplus-trend-card">
        <div class="mt-4">
          <LineChart
            points={surplusTrendPoints}
            title="Daily Treasury Surplus · 7 days"
            description="Daily net treasury surplus or deficit over the last 7 days"
          />
        </div>
      </Card>
    </div>

    <Card testid="treasury-donors-card" label="Top treasury donors">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="card-title mb-0">Top Treasury Donors</h2>
          <p class="text-fg-muted mt-0.5 text-xs">
            Lifetime donations supporting public jobs, UBI, and club infrastructure.
          </p>
        </div>
        <a href="/bank?tab=donate" data-testid="treasury-donate-cta" class="btn-primary text-xs">
          Donate to Treasury
        </a>
      </div>

      {#if treasury.top_donors.length === 0}
        <div class="mt-4">
          <EmptyState testid="treasury-donors-empty" message="No player donations recorded yet." />
        </div>
      {:else}
        <div class="mt-4">
          <Table
            caption="Top 15 treasury donors by lifetime donations"
            testid="treasury-donors-table"
          >
            <thead>
              <tr>
                <th scope="col">Rank</th>
                <th scope="col">Character</th>
                <th scope="col">Total Donated</th>
              </tr>
            </thead>
            <tbody>
              {#each treasury.top_donors as donor (donor.rank)}
                <tr data-testid="treasury-donor-row">
                  <td class="text-fg-secondary font-mono tabular-nums">#{donor.rank}</td>
                  <td class="text-fg font-medium">{donor.name}</td>
                  <td class="font-mono tabular-nums">{formatAmount(donor.total_donations)}</td>
                </tr>
              {/each}
            </tbody>
          </Table>
        </div>
      {/if}
    </Card>
  {/if}
</div>
