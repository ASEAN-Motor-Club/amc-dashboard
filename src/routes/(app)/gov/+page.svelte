<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { SvelteURLSearchParams } from 'svelte/reactivity';
  import CharacterScope from '$lib/components/CharacterScope.svelte';
  import FetchError from '$lib/components/FetchError.svelte';
  import GovEmploymentTab from '$lib/components/gov/GovEmploymentTab.svelte';
  import GovMinistryTab from '$lib/components/gov/GovMinistryTab.svelte';
  import GovTreasuryTab from '$lib/components/gov/GovTreasuryTab.svelte';
  import GovUbiTab from '$lib/components/gov/GovUbiTab.svelte';
  import type { GovTab } from '$lib/components/gov/types';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import Tabs, { type TabItem } from '$lib/components/ui/Tabs.svelte';
  import type { ActionData, PageData } from './$types';

  const TABS: readonly TabItem[] = [
    { id: 'employment', label: 'Employment' },
    { id: 'ubi', label: 'UBI & Subsidies' },
    { id: 'treasury', label: 'Treasury & Reserves' },
    { id: 'ministry', label: 'Ministry' },
  ];

  let { data, form = null }: { data: PageData; form?: ActionData | null } = $props();

  let activeTab = $derived<GovTab>(data.tab);

  function handleTabChange(nextId: string): void {
    const tab = nextId as GovTab;
    activeTab = tab;
    const params = new SvelteURLSearchParams(page.url.search);
    if (tab === 'employment') {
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

  const overviewData = $derived(data.overview.state === 'ok' ? data.overview.data : null);
  const treasuryData = $derived(data.treasury.state === 'ok' ? data.treasury.data : null);
</script>

<svelte:head><title>Government · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-5xl space-y-6">
  <PageHeader
    title="Government Hub"
    description="Government employment, Universal Basic Income, public treasury, and Ministry operations."
  />

  {#if data.gov.state === 'ok'}
    {@const gov = data.gov.data}
    <CharacterScope characterGuid={gov.character_guid} characterName={gov.character_name} />

    <Tabs tabs={TABS} bind:activeTab label="Government hub sections" onChange={handleTabChange} />

    <div role="tabpanel" aria-labelledby={`tab-${activeTab}`}>
      {#if activeTab === 'employment'}
        <GovEmploymentTab
          {gov}
          series={data.series}
          overview={overviewData}
          days={data.days}
          {form}
        />
      {:else if activeTab === 'ubi'}
        <GovUbiTab overview={overviewData} {form} />
      {:else if activeTab === 'treasury'}
        <GovTreasuryTab treasury={treasuryData} targetDate={data.targetDate} />
      {:else if activeTab === 'ministry'}
        <GovMinistryTab treasury={treasuryData} />
      {/if}
    </div>
  {:else}
    <FetchError
      state={data.gov.state === 'error' ? 'error' : data.gov.state}
      resource="gov record"
      status={data.gov.state === 'error' ? data.gov.status : undefined}
    />
  {/if}
</section>
