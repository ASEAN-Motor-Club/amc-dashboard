<script lang="ts">
  import FetchError from '$lib/components/FetchError.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  const credits = $derived(data.credits.state === 'ok' ? data.credits.data : null);
</script>

<svelte:head><title>Credits · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-5xl space-y-6">
  <div class="flex flex-wrap items-start justify-between gap-4">
    <PageHeader
      title={credits?.title ?? 'Credits'}
      description="ASEAN Motor Club contributors, supporters, and community maintainers."
    />
    <a
      href="/community"
      class="rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-200 transition hover:border-slate-500 hover:text-white"
    >
      ← Community
    </a>
  </div>

  {#if data.credits.state !== 'ok'}
    <FetchError
      state={data.credits.state === 'error' ? 'error' : data.credits.state}
      resource="credits"
      status={data.credits.state === 'error' ? data.credits.status : undefined}
    />
  {:else if credits}
    {#if credits.intro}
      <Card testid="credits-intro">
        <p class="text-sm leading-relaxed text-slate-200">{credits.intro}</p>
      </Card>
    {/if}

    {#if credits.sections.length === 0}
      <EmptyState message="No contributor credits are currently listed." testid="credits-empty" />
    {:else}
      <div class="grid gap-4 md:grid-cols-2" data-testid="credits-sections">
        {#each credits.sections as section (section.title)}
          <Card title={section.title} label={section.title} testid="credits-section">
            {#if section.subtitle}
              <p class="mt-1 text-xs text-slate-400">{section.subtitle}</p>
            {/if}

            <ul class="mt-3 space-y-2.5">
              {#each section.entries as entry, idx (idx + ':' + entry.raw)}
                <li class="rounded-lg border border-slate-800/80 bg-slate-950/50 px-3 py-2 text-sm">
                  {#if entry.label}
                    <p class="text-xs font-semibold tracking-wide text-slate-400 uppercase">
                      {entry.label}
                    </p>
                  {/if}

                  {#if entry.names.length > 0}
                    <div class="mt-1 flex flex-wrap gap-1.5">
                      {#each entry.names as name (name)}
                        <StatusBadge tone="info">{name}</StatusBadge>
                      {/each}
                    </div>
                  {/if}

                  {#if entry.note && !entry.label}
                    <p class="mt-1.5 text-xs text-slate-300">{entry.note}</p>
                  {:else if entry.label && entry.names.length === 0 && entry.note}
                    <p class="mt-1 text-sm text-slate-200">{entry.note}</p>
                  {:else if entry.names.length === 0 && !entry.note}
                    <p class="text-sm text-slate-200">{entry.raw}</p>
                  {/if}
                </li>
              {/each}
            </ul>
          </Card>
        {/each}
      </div>
    {/if}
  {/if}
</section>
