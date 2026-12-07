<script lang="ts">
  import { page } from '$app/state';
  import AccountSettings from '$lib/components/settings/AccountSettings.svelte';
  import FetchError from '$lib/components/FetchError.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import { normalizeTheme } from '$lib/theme/themes';
  import type { ActionData, PageData } from './$types';

  let { data, form = null }: { data: PageData; form?: ActionData | null } = $props();

  const discordStatus = $derived(page.url.searchParams.get('discord'));
  const activeTheme = $derived(normalizeTheme(data.theme));
</script>

<svelte:head><title>Settings · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-5xl space-y-6">
  <PageHeader
    title="Settings"
    description="Theme appearance, account language preference, Discord link details, and character settings shortcuts."
  />

  {#if data.account.state === 'ok'}
    <AccountSettings account={data.account.data} {form} {discordStatus} theme={activeTheme} />
  {:else}
    <FetchError
      state={data.account.state === 'error' ? 'error' : data.account.state}
      resource="account settings"
      status={data.account.state === 'error' ? data.account.status : undefined}
    />
  {/if}
</section>
