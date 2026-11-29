<script lang="ts">
  import BankSummary from '$lib/components/bank/BankSummary.svelte';
  import LedgerTable from '$lib/components/bank/LedgerTable.svelte';
  import FetchError from '$lib/components/FetchError.svelte';
  import CharacterScope from '$lib/components/CharacterScope.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
</script>

<svelte:head>
  <title>Bank · AMC Player Dashboard</title>
</svelte:head>

<section class="mx-auto max-w-4xl space-y-6">
  <div>
    <h1 class="text-2xl font-semibold">Bank</h1>
    <p class="mt-1 text-sm text-slate-400">Your own account, scoped to the signed-in player.</p>
  </div>

  {#if data.bank.state === 'ok'}
    <CharacterScope
      characterGuid={data.bank.data.character_guid}
      characterName={data.bank.data.character_name}
    />
    <BankSummary bank={data.bank.data} />
    <LedgerTable entries={data.bank.data.ledger} />
  {:else if data.bank.state === 'error'}
    <FetchError state="error" status={data.bank.status} resource="bank data" />
  {:else}
    <FetchError state={data.bank.state} resource="bank data" />
  {/if}
</section>
