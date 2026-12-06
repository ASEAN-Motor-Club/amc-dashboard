<script lang="ts">
  import DeliveryTable from '$lib/components/deliveries/DeliveryTable.svelte';
  import DeliveryTotals from '$lib/components/deliveries/DeliveryTotals.svelte';
  import BarChart from '$lib/components/charts/BarChart.svelte';
  import FetchError from '$lib/components/FetchError.svelte';
  import CharacterScope from '$lib/components/CharacterScope.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import { SERIES_DAYS } from '$lib/charts';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
</script>

<svelte:head><title>Deliveries · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-5xl space-y-6">
  <PageHeader title="Deliveries" description="Cargo runs recorded for your selected character." />
  {#if data.deliveries.state === 'ok'}
    <CharacterScope
      characterGuid={data.deliveries.data.character_guid}
      characterName={data.deliveries.data.character_name}
    />
    <DeliveryTotals
      totals={data.deliveries.data.totals}
      days={data.days}
      seriesDays={data.seriesDays}
    />

    {#if data.series.state === 'ok'}
      <Card testid="delivery-earnings-bars" label="Delivery earnings series">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <h2 class="card-title">Earnings over {data.seriesDays} days</h2>
          <nav aria-label="Delivery series window" class="flex flex-wrap gap-2">
            {#each SERIES_DAYS as option (option)}
              <a
                href={`/deliveries?days=${data.days}&series=${option}`}
                data-testid={`delivery-series-${option}`}
                aria-current={option === data.seriesDays ? 'page' : undefined}
                class="rounded-md border border-slate-700 px-2.5 py-1 text-xs font-medium {option ===
                data.seriesDays
                  ? 'bg-slate-700 text-slate-50'
                  : 'text-slate-300 hover:bg-slate-800'}"
              >
                {option} days
              </a>
            {/each}
          </nav>
        </div>
        <div class="mt-4">
          <BarChart
            points={data.series.data.points}
            title={`Delivery earnings · ${data.seriesDays} days`}
            description="Daily delivery payments over the selected window"
          />
        </div>
      </Card>
    {:else}
      <FetchError
        state={data.series.state === 'error' ? 'error' : data.series.state}
        resource="delivery series"
        status={data.series.state === 'error' ? data.series.status : undefined}
      />
    {/if}

    <DeliveryTable
      deliveries={data.deliveries.data.deliveries}
      totals={data.deliveries.data.totals}
    />
  {:else}
    <FetchError
      state={data.deliveries.state === 'error' ? 'error' : data.deliveries.state}
      resource="deliveries"
      status={data.deliveries.state === 'error' ? data.deliveries.status : undefined}
    />
  {/if}
</section>
