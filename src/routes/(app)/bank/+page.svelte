<script lang="ts">
  import BankSummary from '$lib/components/bank/BankSummary.svelte';
  import LedgerTable from '$lib/components/bank/LedgerTable.svelte';
  import MoneyDesk from '$lib/components/bank/MoneyDesk.svelte';
  import RatesCard from '$lib/components/bank/RatesCard.svelte';
  import BarChart from '$lib/components/charts/BarChart.svelte';
  import LineChart from '$lib/components/charts/LineChart.svelte';
  import CharacterScope from '$lib/components/CharacterScope.svelte';
  import FetchError from '$lib/components/FetchError.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import { cashflowPoints } from '$lib/ledger';
  import { SERIES_DAYS } from '$lib/charts';
  import type { ActionData, PageData } from './$types';

  let { data, form = null }: { data: PageData; form?: ActionData | null } = $props();
</script>

<svelte:head>
  <title>Bank · AMC Player Dashboard</title>
</svelte:head>

<section class="mx-auto max-w-4xl space-y-6">
  <PageHeader title="Bank" description="Your own account, scoped to the signed-in player." />

  {#if data.bank.state === 'ok'}
    <CharacterScope
      characterGuid={data.bank.data.character_guid}
      characterName={data.bank.data.character_name}
    />
    <BankSummary bank={data.bank.data} />

    {#if data.balanceSeries.state === 'ok'}
      <Card testid="bank-balance-sparkline" label="Bank balance series">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <h2 class="card-title mb-0">Balance over {data.seriesDays} days</h2>
          <nav aria-label="Balance series window" class="flex flex-wrap gap-1.5">
            {#each SERIES_DAYS as option (option)}
              <a
                href={`/bank?page=${data.query.page}&limit=${data.query.limit}&direction=${data.query.direction}&series=${option}`}
                data-testid={`balance-series-${option}`}
                aria-current={option === data.seriesDays ? 'page' : undefined}
                class="rounded-[2px] px-2.5 py-1 text-xs font-medium transition {option ===
                data.seriesDays
                  ? 'bg-accent text-on-accent'
                  : 'bg-panel text-fg-secondary hover:bg-hover hover:text-fg'}"
              >
                {option} days
              </a>
            {/each}
          </nav>
        </div>
        <div class="mt-4">
          <LineChart
            points={data.balanceSeries.data.points}
            title={`Bank balance · ${data.seriesDays} days`}
            description="Daily closing checking-account balance over the selected window"
          />
        </div>
      </Card>
    {:else}
      <FetchError
        state={data.balanceSeries.state === 'error' ? 'error' : data.balanceSeries.state}
        resource="balance series"
        status={data.balanceSeries.state === 'error' ? data.balanceSeries.status : undefined}
      />
    {/if}

    <RatesCard
      savingRate={data.bank.data.saving_rate}
      repaymentRate={data.bank.data.repayment_rate ?? 0}
      {form}
    />

    <MoneyDesk
      bank={data.bank.data}
      attemptId={data.attemptId}
      presence={data.presence.state === 'ok' ? data.presence.data : null}
      {form}
    />

    {#if data.cashflowSeries.state === 'ok' || data.ledger.state === 'ok'}
      {@const useCashflowSeries = data.cashflowSeries.state === 'ok'}
      <Card testid="bank-cashflow-bars" label="Bank cashflow series">
        <h2 class="card-title">
          Daily cashflow{useCashflowSeries ? ` · ${data.seriesDays} days` : ''}
        </h2>
        <div class="mt-4">
          <BarChart
            points={data.cashflowSeries.state === 'ok'
              ? data.cashflowSeries.data.points
              : data.ledger.state === 'ok'
                ? cashflowPoints(data.ledger.data.items)
                : []}
            title="Daily cashflow"
            description={useCashflowSeries
              ? 'Net daily cashflow over the selected window'
              : 'Net credits minus debits each day, derived from this page of the ledger'}
          />
        </div>
      </Card>
    {/if}

    {#if data.ledger.state === 'ok'}
      <LedgerTable
        items={data.ledger.data.items}
        page={data.query.page}
        limit={data.query.limit}
        total={data.ledger.data.total}
        direction={data.query.direction}
        hasMore={data.ledger.data.has_more}
        seriesDays={data.seriesDays}
      />
    {:else}
      <FetchError
        state={data.ledger.state === 'error' ? 'error' : data.ledger.state}
        resource="bank ledger"
        status={data.ledger.state === 'error' ? data.ledger.status : undefined}
      />
    {/if}
  {:else if data.bank.state === 'error'}
    <FetchError state="error" status={data.bank.status} resource="bank data" />
  {:else}
    <FetchError state={data.bank.state} resource="bank data" />
  {/if}
</section>
