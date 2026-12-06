<script lang="ts">
  import CommandTable from '$lib/components/commands/CommandTable.svelte';
  import FetchError from '$lib/components/FetchError.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import { visibleCommands } from '$lib/commands';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
  let category = $state('All');
  let includeDeprecated = $state(false);
  let search = $state('');

  const categories = $derived([
    'All',
    ...new Set(
      (data.commands.state === 'ok' ? data.commands.data.commands : []).map((c) => c.category),
    ),
  ]);
  const shown = $derived(
    data.commands.state === 'ok'
      ? visibleCommands(data.commands.data.commands, category, includeDeprecated, search)
      : [],
  );
</script>

<svelte:head><title>Commands · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-5xl space-y-6">
  <PageHeader
    title="Commands"
    description="Commands that change game state stay in-game — except bank withdrawals and chat."
  />

  {#if data.commands.state === 'ok'}
    <Card>
      <div class="mb-4 flex flex-wrap items-center gap-4 text-sm">
        <label class="flex items-center gap-2">
          Search
          <input
            data-testid="command-search"
            type="search"
            bind:value={search}
            placeholder="Filter by name, alias, or description…"
            class="rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-slate-100 placeholder:text-slate-400"
          />
        </label>
        <label class="flex items-center gap-2">
          Category
          <select
            data-testid="category-filter"
            bind:value={category}
            class="rounded border border-slate-700 bg-slate-900 px-2 py-1"
          >
            {#each categories as option (option)}<option>{option}</option>{/each}
          </select>
        </label>
        <label class="flex items-center gap-2">
          <input data-testid="deprecated-filter" type="checkbox" bind:checked={includeDeprecated} />
          Show deprecated
        </label>
      </div>
      <CommandTable commands={shown} />
      <p data-testid="command-count" class="mt-4 text-sm text-slate-400">{shown.length} commands</p>
    </Card>
  {:else}
    <FetchError
      state={data.commands.state === 'error' ? 'error' : data.commands.state}
      resource="command catalogue"
      status={data.commands.state === 'error' ? data.commands.status : undefined}
    />
  {/if}
</section>
