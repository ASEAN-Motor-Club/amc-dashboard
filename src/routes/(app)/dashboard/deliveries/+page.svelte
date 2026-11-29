<script lang="ts">
  import DeliveryTable from '$lib/components/deliveries/DeliveryTable.svelte';
  import DeliveryTotals from '$lib/components/deliveries/DeliveryTotals.svelte';
  import BarChart from '$lib/components/charts/BarChart.svelte';
  import FetchError from '$lib/components/FetchError.svelte';
  import CharacterScope from '$lib/components/CharacterScope.svelte';
  import { SERIES_DAYS } from '$lib/charts';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
</script>

<svelte:head><title>Deliveries · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-5xl space-y-6">
  <h1 class="text-2xl font-semibold">Deliveries</h1>
  {#if data.deliveries.state === 'ok'}
    <CharacterScope
      characterGuid={data.deliveries.data.character_guid}
      characterName={data.deliveries.data.character_name}
    />
    <DeliveryTotals totals={data.deliveries.data.totals} days={data.days} />

    {#if data.series.state === 'ok'}
      <section
        data-testid="delivery-earnings-bars"
        aria-label="Delivery earnings series"
        class="rounded-xl border border-slate-800 bg-slate-900/60 p-5"
      >
        <div class="flex flex-wrap items-center justify-between gap-3">
          <h2 class="text-lg font-semibold">Earnings over {data.seriesDays} days</h2>
          <nav aria-label="Delivery series window" class="flex flex-wrap gap-2">
            {#each SERIES_DAYS as option (option)}
              <a
                href={`/dashboard/deliveries?days=${data.days}&series=${option}`}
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
      </section>
    {/if}

    <DeliveryTable deliveries={data.deliveries.data.deliveries} />
  {:else}
    <FetchError
      state={data.deliveries.state === 'error' ? 'error' : data.deliveries.state}
      resource="deliveries"
      status={data.deliveries.state === 'error' ? data.deliveries.status : undefined}
    />
  {/if}
</section>
