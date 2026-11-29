<script lang="ts">
  import DeliveryTable from '$lib/components/deliveries/DeliveryTable.svelte';
  import DeliveryTotals from '$lib/components/deliveries/DeliveryTotals.svelte';
  import FetchError from '$lib/components/FetchError.svelte';
  import CharacterScope from '$lib/components/CharacterScope.svelte';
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
    <DeliveryTable deliveries={data.deliveries.data.deliveries} />
  {:else}
    <FetchError
      state={data.deliveries.state === 'error' ? 'error' : data.deliveries.state}
      resource="deliveries"
      status={data.deliveries.state === 'error' ? data.deliveries.status : undefined}
    />
  {/if}
</section>
