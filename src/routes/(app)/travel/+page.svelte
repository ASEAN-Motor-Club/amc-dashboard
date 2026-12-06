<script lang="ts">
  import CharacterScope from '$lib/components/CharacterScope.svelte';
  import FetchError from '$lib/components/FetchError.svelte';
  import TravelDirectory from '$lib/components/tools/TravelDirectory.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import type { ActionData, PageData } from './$types';

  let { data, form = null }: { data: PageData; form?: ActionData | null } = $props();
</script>

<svelte:head><title>Travel · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-5xl space-y-6">
  <PageHeader
    title="Travel"
    description="Fast-travel your online character to public named teleport points."
  />

  {#if data.travel.state === 'ok'}
    <CharacterScope
      characterGuid={data.travel.data.character_guid}
      characterName={data.travel.data.character_name}
    />
    <TravelDirectory travel={data.travel.data} {form} />
  {:else}
    <FetchError
      state={data.travel.state === 'error' ? 'error' : data.travel.state}
      resource="teleport directory"
      status={data.travel.state === 'error' ? data.travel.status : undefined}
    />
  {/if}
</section>
