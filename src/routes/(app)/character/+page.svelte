<script lang="ts">
  import CharacterScope from '$lib/components/CharacterScope.svelte';
  import CharacterSheet from '$lib/components/character/CharacterSheet.svelte';
  import FetchError from '$lib/components/FetchError.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import type { ActionData, PageData } from './$types';

  let { data, form = null }: { data: PageData; form?: ActionData | null } = $props();

  const locationData = $derived(data.location.state === 'ok' ? data.location.data : null);
</script>

<svelte:head><title>Character · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-5xl space-y-6">
  <PageHeader
    title="Character"
    description="Full character sheet, skill levels, role flags, last known location, and rename."
  />

  {#if data.sheet.state === 'ok'}
    <CharacterScope
      characterGuid={data.sheet.data.character_guid}
      characterName={data.sheet.data.character_name}
    />
    <CharacterSheet sheet={data.sheet.data} location={locationData} {form} />
  {:else}
    <FetchError
      state={data.sheet.state === 'error' ? 'error' : data.sheet.state}
      resource="character sheet"
      status={data.sheet.state === 'error' ? data.sheet.status : undefined}
    />
  {/if}
</section>
