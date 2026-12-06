<script lang="ts">
  import FetchError from '$lib/components/FetchError.svelte';
  import CharacterScope from '$lib/components/CharacterScope.svelte';
  import GovChart from '$lib/components/gov/GovChart.svelte';
  import LineChart from '$lib/components/charts/LineChart.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import Table from '$lib/components/ui/Table.svelte';
  import { SERIES_DAYS } from '$lib/charts';
  import { formatAmount, formatDate } from '$lib/format';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
</script>

<svelte:head><title>Gov record · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-5xl space-y-6">
  <PageHeader title="Gov record" description="Government employment status and contributions." />
  {#if data.gov.state === 'ok'}
    {@const gov = data.gov.data}
    <CharacterScope characterGuid={gov.character_guid} characterName={gov.character_name} />
    <Card label="Government status">
      <p class="text-xs tracking-wide text-slate-400 uppercase">Status</p>
      <p data-testid="gov-status" class="mt-2 text-lg font-medium">
        {gov.is_employee ? `Employee · level ${gov.level}` : 'Not currently an employee'}
      </p>
      <p data-testid="gov-contributions" class="mt-2 text-sm text-slate-400 tabular-nums">
        {formatAmount(gov.contributions)} lifetime contributions
      </p>
    </Card>

    {#if data.series.state === 'ok'}
      <Card testid="gov-series-chart" label="Gov contribution series">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <h2 class="card-title">Contributions over {data.days} days</h2>
          <nav aria-label="Gov series window" class="flex flex-wrap gap-2">
            {#each SERIES_DAYS as option (option)}
              <a
                href={`/gov?days=${option}`}
                data-testid={`gov-series-${option}`}
                aria-current={option === data.days ? 'page' : undefined}
                class="rounded-md border border-slate-700 px-2.5 py-1 text-xs font-medium {option ===
                data.days
                  ? 'bg-slate-700 text-slate-50'
                  : 'text-slate-300 hover:bg-slate-800'}"
              >
                {option} days
              </a>
            {/each}
          </nav>
        </div>
        <div class="mt-4">
          <LineChart
            points={data.series.data.points}
            title={`Gov contributions · ${data.days} days`}
            description="Daily government contributions over the selected window"
          />
        </div>
      </Card>
    {:else}
      <FetchError
        state={data.series.state === 'error' ? 'error' : data.series.state}
        resource="gov series"
        status={data.series.state === 'error' ? data.series.status : undefined}
      />
    {/if}

    {#if !gov.is_employee}
      <p data-testid="gov-inactive" class="state-warning">
        Your government role has expired. Your contributions are preserved.
      </p>
    {:else}
      <p class="text-sm text-slate-400">Role active until {formatDate(gov.until ?? '')}.</p>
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
                  <td>{month.month}</td>
                  <td class="tabular-nums">{formatAmount(month.contribution)}</td>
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
        {#each gov.recent as event, index (`${event.timestamp}:${index}`)}
          <p data-testid="gov-event" class="mt-2 text-sm text-slate-400">
            {formatDate(event.timestamp, true)} · {formatAmount(event.contribution)}
          </p>
        {/each}
      {/if}
    </Card>
  {:else}
    <FetchError
      state={data.gov.state === 'error' ? 'error' : data.gov.state}
      resource="gov record"
      status={data.gov.state === 'error' ? data.gov.status : undefined}
    />
  {/if}
</section>
