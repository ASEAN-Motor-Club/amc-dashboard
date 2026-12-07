<script lang="ts">
  import FetchError from '$lib/components/FetchError.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import { formatCountdown, formatDate } from '$lib/format';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
</script>

<svelte:head><title>Supply chain · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-5xl space-y-6">
  <PageHeader
    title="Supply chain"
    description="Active and upcoming club-wide supply-chain mobilization events."
  />

  {#if data.events.state === 'ok'}
    {#if data.events.data.length === 0}
      <EmptyState
        testid="supply-chain-empty"
        message="No active or upcoming supply-chain events right now."
      />
    {:else}
      <div class="grid gap-4 md:grid-cols-2" data-testid="supply-chain-list">
        {#each data.events.data as event (event.id)}
          <a
            href={`/supply-chain/${event.id}`}
            data-testid="supply-chain-card"
            class="card hover:bg-hover block space-y-3 transition"
          >
            <div class="flex flex-wrap items-start justify-between gap-2">
              <h2 class="card-title text-fg mb-0">{event.name}</h2>
              <StatusBadge
                tone={event.is_active ? 'ok' : 'info'}
                label={event.is_active ? 'Active' : 'Upcoming'}
              />
            </div>
            <p class="text-fg-muted font-mono text-xs tabular-nums">
              {formatDate(event.start_at, true)} – {formatDate(event.end_at, true)}
            </p>
            <div class="text-accent flex items-center justify-between text-xs font-medium">
              <span class="font-mono tabular-nums">{formatCountdown(event.end_at)}</span>
              <span>View objectives &amp; leaderboard →</span>
            </div>
          </a>
        {/each}
      </div>
    {/if}
  {:else}
    <FetchError state="error" status={data.events.status} resource="supply-chain events" />
  {/if}
</section>
