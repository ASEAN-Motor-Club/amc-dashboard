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
      <div
        data-testid="admin-commands-strip"
        class="rounded-xl border border-rose-800/70 bg-rose-950/30 p-4"
      >
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="space-y-1">
            <div class="flex items-center gap-2">
              <StatusBadge tone="danger">Admin</StatusBadge>
              <h2 class="text-sm font-semibold text-rose-100">
                Admin Commands ({adminCommands.length})
              </h2>
            </div>
            <p class="text-xs text-rose-200/80">
              Your account has administrator privileges. Admin-only commands are unlocked in this
              catalogue.
            </p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button
              type="button"
              data-testid="admin-category-jump"
              onclick={() => (category = category === 'Admin' ? 'All' : 'Admin')}
              class="rounded-md border border-rose-700 bg-rose-900/40 px-3 py-1.5 text-xs font-medium text-rose-100 hover:bg-rose-900/70"
            >
              {category === 'Admin' ? 'Show all categories' : 'Filter Admin commands'}
            </button>
            <a
              href="/admin"
              class="rounded-md bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
            >
              Open Admin Console →
            </a>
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
              class="inline-flex items-center gap-1.5 rounded-full border border-sky-800/80 bg-sky-950/50 px-3 py-1 text-xs font-medium text-sky-200 transition hover:border-sky-500 hover:bg-sky-900/60"
            >
              <span>{target.label}</span>
              <span class="text-sky-400 tabular-nums">({target.commands.length})</span>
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
              class="rounded-full border px-2.5 py-1 text-xs font-medium transition {active
                ? 'border-sky-500 bg-sky-500/15 text-sky-200'
                : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-600 hover:text-slate-100'}"
            >
              {option}
              {#if option !== 'All'}
                <span class="ml-1 text-slate-400 tabular-nums">
                  ({categoryCounts.get(option) ?? 0})
                </span>
              {/if}
            </button>
          {/each}
        </div>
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
