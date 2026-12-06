<script lang="ts">
  import FetchError from '$lib/components/FetchError.svelte';
  import PowerCalculator from '$lib/components/tools/PowerCalculator.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import type { ActionData, PageData } from './$types';

  let { data, form = null }: { data: PageData; form?: ActionData | null } = $props();
</script>

<svelte:head><title>Power calculator · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-5xl space-y-6">
  <PageHeader
    title="Power calculator"
    description="Compute exact engine + intake + turbo dyno setups and find builds for a target HP or TT class."
  />

  {#if data.parts.state === 'ok'}
    <PowerCalculator
      vehicles={data.vehicles.state === 'ok' ? data.vehicles.data.vehicles : []}
      classes={data.vehicles.state === 'ok' ? data.vehicles.data.classes : []}
      parts={data.parts.data}
      initialSetup={data.initialSetup}
      version={data.version.state === 'ok' ? data.version.data : null}
      {form}
    />
  {:else}
    <FetchError
      state={data.parts.state === 'error' ? 'error' : data.parts.state}
      resource="power calculator data"
      status={data.parts.state === 'error' ? data.parts.status : undefined}
    />
  {/if}
</section>
