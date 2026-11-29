<script lang="ts">
  import CommandTable from '$lib/components/commands/CommandTable.svelte';
  import FetchError from '$lib/components/FetchError.svelte';
  import { visibleCommands } from '$lib/commands';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
  let category = $state('All');
  let includeDeprecated = $state(false);

  const categories = $derived([
    'All',
    ...new Set(
      (data.commands.state === 'ok' ? data.commands.data.commands : []).map((c) => c.category),
    ),
  ]);
  const shown = $derived(
    data.commands.state === 'ok'
      ? visibleCommands(data.commands.data.commands, category, includeDeprecated)
      : [],
  );
</script>

<svelte:head><title>Commands · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-5xl space-y-6">
  <h1 class="text-2xl font-semibold">Commands</h1>
  <p class="text-sm text-slate-400">
    Read-only catalogue. Anything that changes game state stays in-game.
  </p>

  {#if data.commands.state === 'ok'}
    <div class="flex flex-wrap items-center gap-4 text-sm">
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
    <p data-testid="command-count" class="text-sm text-slate-400">{shown.length} commands</p>
  {:else}
    <FetchError
      state={data.commands.state === 'error' ? 'error' : data.commands.state}
      resource="command catalogue"
      status={data.commands.state === 'error' ? data.commands.status : undefined}
    />
  {/if}
</section>
