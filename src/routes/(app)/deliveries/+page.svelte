<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { SvelteURLSearchParams } from 'svelte/reactivity';
  import BarChart from '$lib/components/charts/BarChart.svelte';
  import SessionsPanel from '$lib/components/character/SessionsPanel.svelte';
  import CharacterScope from '$lib/components/CharacterScope.svelte';
  import DeliveryTable from '$lib/components/deliveries/DeliveryTable.svelte';
  import DeliveryTotals from '$lib/components/deliveries/DeliveryTotals.svelte';
  import FetchError from '$lib/components/FetchError.svelte';
  import DeliveriesSummaryPanel from '$lib/components/settings/DeliveriesSummaryPanel.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import Tabs, { type TabItem } from '$lib/components/ui/Tabs.svelte';
  import { SERIES_DAYS } from '$lib/charts';
  import type { DeliveriesTab } from './+page.server';
  import type { PageData } from './$types';

  const TABS: readonly TabItem[] = [
    { id: 'overview', label: 'Overview & Log' },
    { id: 'summary', label: 'Cargo & Daily Summary' },
    { id: 'sessions', label: 'Play Sessions' },
  ];

  let { data }: { data: PageData } = $props();
  let activeTab = $derived<DeliveriesTab>(data.tab);

  function handleTabChange(nextId: string): void {
    const tab = nextId as DeliveriesTab;
    activeTab = tab;
    const params = new SvelteURLSearchParams(page.url.search);
    if (tab === 'overview') {
      params.delete('tab');
    } else {
      params.set('tab', tab);
    }
    const query = params.toString();
    void goto(query ? `${page.url.pathname}?${query}` : page.url.pathname, {
      replaceState: true,
      noScroll: true,
      keepFocus: true,
    });
  }
</script>

<svelte:head><title>Deliveries · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-5xl space-y-6">
  <PageHeader
    title="Deliveries"
    description="Cargo runs, cargo/daily breakdown, and play sessions for your selected character."
  />

  {#if data.deliveries.state === 'ok'}
    <CharacterScope
      characterGuid={data.deliveries.data.character_guid}
      characterName={data.deliveries.data.character_name}
    />

    <Tabs tabs={TABS} bind:activeTab label="Deliveries sections" onChange={handleTabChange} />

    <div role="tabpanel" aria-labelledby={`tab-${activeTab}`}>
      {#if activeTab === 'overview'}
        <div class="space-y-6">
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
                      class="rounded-[2px] border px-2.5 py-1 font-mono text-xs font-medium transition {option ===
                      data.seriesDays
                        ? 'border-accent bg-accent-soft text-accent'
                        : 'border-rule bg-panel text-fg-secondary hover:bg-hover hover:text-fg'}"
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
        </div>
      {:else if activeTab === 'summary'}
        {#if data.summary.state === 'ok'}
          <DeliveriesSummaryPanel summary={data.summary.data} />
        {:else}
          <FetchError
            state={data.summary.state === 'error' ? 'error' : data.summary.state}
            resource="delivery summary"
            status={data.summary.state === 'error' ? data.summary.status : undefined}
          />
        {/if}
      {:else if activeTab === 'sessions'}
        {#if data.sessions.state === 'ok'}
          <SessionsPanel sessions={data.sessions.data} />
        {:else}
          <FetchError
            state={data.sessions.state === 'error' ? 'error' : data.sessions.state}
            resource="play sessions"
            status={data.sessions.state === 'error' ? data.sessions.status : undefined}
          />
        {/if}
      {/if}
    </div>
  {:else}
    <FetchError
      state={data.deliveries.state === 'error' ? 'error' : data.deliveries.state}
      resource="deliveries"
      status={data.deliveries.state === 'error' ? data.deliveries.status : undefined}
    />
  {/if}
</section>
