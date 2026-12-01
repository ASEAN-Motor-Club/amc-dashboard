<script lang="ts">
  import FetchError from '$lib/components/FetchError.svelte';
  import StreakSummary from '$lib/components/streak/StreakSummary.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
</script>

<svelte:head><title>Login streak · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-5xl space-y-6">
  <PageHeader
    title="Login streak"
    description="Your daily login reward, account-wide shield days and the name tag they earn."
  />
  {#if data.streak.state === 'ok'}
    <StreakSummary streak={data.streak.data} />
    <p class="text-sm text-slate-400">
      The streak is tied to your Steam account, not the selected character, so it does not change
      when you switch characters.
    </p>
  {:else}
    <FetchError
      state={data.streak.state === 'error' ? 'error' : data.streak.state}
      resource="login streak"
      status={data.streak.state === 'error' ? data.streak.status : undefined}
    />
  {/if}
</section>
