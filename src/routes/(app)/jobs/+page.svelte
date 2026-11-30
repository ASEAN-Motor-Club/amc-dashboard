<script lang="ts">
  import FetchError from '$lib/components/FetchError.svelte';
  import CharacterScope from '$lib/components/CharacterScope.svelte';
  import JobList from '$lib/components/jobs/JobList.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
</script>

<svelte:head><title>Jobs · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-5xl space-y-6">
  <h1 class="text-2xl font-semibold">Jobs</h1>
  {#if data.jobs.state === 'ok'}
    <CharacterScope
      characterGuid={data.jobs.data.character_guid}
      characterName={data.jobs.data.character_name}
    />
    <JobList active={data.jobs.data.active} history={data.jobs.data.history} />
  {:else}
    <FetchError
      state={data.jobs.state === 'error' ? 'error' : data.jobs.state}
      resource="jobs"
      status={data.jobs.state === 'error' ? data.jobs.status : undefined}
    />
  {/if}
</section>
