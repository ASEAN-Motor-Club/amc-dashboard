<script lang="ts">
  import { SvelteMap } from 'svelte/reactivity';
  import CommandTable from '$lib/components/commands/CommandTable.svelte';
  import FetchError from '$lib/components/FetchError.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import { visibleCommands } from '$lib/commands';
  import type { DashboardCommand } from '$lib/types';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
  let category = $state('All');
  let includeDeprecated = $state(false);
  let webPanelOnly = $state(false);
  let search = $state('');

  function normalizePanelHref(webPanel: string): string {
    const path = webPanel.startsWith('/dashboard/')
      ? webPanel.slice('/dashboard'.length)
      : webPanel;
    return path.startsWith('/') ? path : `/${path}`;
  }

  function panelLabel(href: string): string {
    const clean = href.replace(/^\//, '');
    if (!clean) return 'Dashboard';
    return clean
      .split('/')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1).replace(/-/g, ' '))
      .join(' · ');
  }

  const allCommands = $derived<DashboardCommand[]>(
    data.commands.state === 'ok' ? data.commands.data.commands : [],
  );

  const isAdmin = $derived(Boolean(data.capabilities?.admin));

  const categories = $derived([
    'All',
    ...new Set(allCommands.filter((c) => isAdmin || c.category !== 'Admin').map((c) => c.category)),
  ]);

  const categoryCounts = $derived.by(() => {
    const counts = new SvelteMap<string, number>();
    for (const cmd of allCommands) {
      if (!includeDeprecated && cmd.deprecated) continue;
      if (!isAdmin && cmd.category === 'Admin') continue;
      counts.set(cmd.category, (counts.get(cmd.category) ?? 0) + 1);
    }
    return counts;
  });

  const adminCommands = $derived(
    allCommands.filter((c) => c.category === 'Admin' && (includeDeprecated || !c.deprecated)),
  );

  const webPanelRoutes = $derived.by(() => {
    const grouped = new SvelteMap<string, { href: string; label: string; commands: string[] }>();
    for (const cmd of allCommands) {
      if (!cmd.webPanel || cmd.deprecated) continue;
      const href = normalizePanelHref(cmd.webPanel);
      const existing = grouped.get(href);
      if (existing) {
        if (!existing.commands.includes(cmd.command)) {
          existing.commands.push(cmd.command);
        }
      } else {
        grouped.set(href, {
          href,
          label: panelLabel(href),
          commands: [cmd.command],
        });
      }
    }
    return [...grouped.values()].sort((a, b) => a.label.localeCompare(b.label));
  });

  const shown = $derived.by(() => {
    const base = visibleCommands(allCommands, category, includeDeprecated, search).filter(
      (c) => isAdmin || c.category !== 'Admin',
    );
    return webPanelOnly ? base.filter((c) => Boolean(c.webPanel)) : base;
  });
</script>

<svelte:head><title>Commands · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-5xl space-y-6">
  <PageHeader
    title="Commands"
    description="In-game chat command reference with direct web dashboard jump links where supported."
  />

  {#if data.commands.state === 'ok'}
    {#if isAdmin && adminCommands.length > 0}
      <div data-testid="admin-commands-strip" class="border-danger bg-danger-soft border-l-3 p-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="space-y-1">
            <div class="flex items-center gap-2">
              <StatusBadge tone="danger">Admin</StatusBadge>
              <h2 class="text-fg text-sm font-semibold">
                Admin Commands ({adminCommands.length})
              </h2>
            </div>
            <p class="text-fg-secondary text-xs">
              Your account has administrator privileges. Admin-only commands are unlocked in this
              catalogue.
            </p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button
              type="button"
              data-testid="admin-category-jump"
              onclick={() => (category = category === 'Admin' ? 'All' : 'Admin')}
              class="btn-secondary"
            >
              {category === 'Admin' ? 'Show all categories' : 'Filter Admin commands'}
            </button>
            <a href="/admin" class="btn-danger">Open Admin Console →</a>
          </div>
        </div>
      </div>
    {/if}

    {#if webPanelRoutes.length > 0}
      <Card title="Web Panel Jump Links" testid="web-panel-jumps">
        <div class="flex flex-wrap gap-2">
          {#each webPanelRoutes as target (target.href)}
            <a
              href={target.href}
              data-testid={`panel-jump-${target.href}`}
              title={target.commands.join(', ')}
              class="border-rule-strong bg-panel text-fg hover:border-accent hover:bg-hover inline-flex items-center gap-1.5 rounded-[2px] border px-2.5 py-1 text-xs font-medium transition"
            >
              <span>{target.label}</span>
              <span class="text-fg-muted font-mono tabular-nums">({target.commands.length})</span>
            </a>
          {/each}
        </div>
      </Card>
    {/if}

    <Card>
      <div class="mb-4 space-y-3">
        <div class="flex flex-wrap items-center gap-4 text-sm">
          <label class="flex items-center gap-2">
            Search
            <input
              data-testid="command-search"
              type="search"
              bind:value={search}
              placeholder="Filter by name, alias, or description…"
              class="input-field placeholder:text-fg-muted text-sm"
            />
          </label>
          <label class="flex items-center gap-2">
            Category
            <select
              data-testid="category-filter"
              bind:value={category}
              class="input-select text-sm"
            >
              {#each categories as option (option)}<option>{option}</option>{/each}
            </select>
          </label>
          <label class="flex items-center gap-2">
            <input data-testid="web-only-filter" type="checkbox" bind:checked={webPanelOnly} />
            Web panel only
          </label>
          <label class="flex items-center gap-2">
            <input
              data-testid="deprecated-filter"
              type="checkbox"
              bind:checked={includeDeprecated}
            />
            Show deprecated
          </label>
        </div>

        <div
          data-testid="category-pills"
          role="group"
          aria-label="Filter by command category"
          class="flex flex-wrap gap-1.5"
        >
          {#each categories as option (option)}
            {@const active = category === option}
            <button
              type="button"
              data-testid={`category-pill-${option}`}
              aria-pressed={active}
              onclick={() => (category = option)}
              class="rounded-[2px] border px-2.5 py-1 text-xs font-medium transition {active
                ? 'border-accent bg-accent-soft text-accent'
                : 'border-rule bg-panel text-fg-secondary hover:border-rule-strong hover:text-fg'}"
            >
              {option}
              {#if option !== 'All'}
                <span class="text-fg-muted ml-1 font-mono tabular-nums">
                  ({categoryCounts.get(option) ?? 0})
                </span>
              {/if}
            </button>
          {/each}
        </div>
      </div>

      <CommandTable commands={shown} />
      <p data-testid="command-count" class="text-fg-muted mt-4 font-mono text-sm tabular-nums">
        {shown.length} commands
      </p>
    </Card>
  {:else}
    <FetchError
      state={data.commands.state === 'error' ? 'error' : data.commands.state}
      resource="command catalogue"
      status={data.commands.state === 'error' ? data.commands.status : undefined}
    />
  {/if}
</section>
