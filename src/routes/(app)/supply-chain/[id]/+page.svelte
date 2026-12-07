<script lang="ts">
  import FetchError from '$lib/components/FetchError.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import Table from '$lib/components/ui/Table.svelte';
  import { formatAmount, formatCountdown, formatDate, progressPercent } from '$lib/format';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
</script>

<svelte:head>
  <title>
    {data.event.state === 'ok' ? `${data.event.data.name} · Supply chain` : 'Supply chain event'} · AMC
    Player Dashboard
  </title>
</svelte:head>

<section class="mx-auto max-w-5xl space-y-6">
  <nav aria-label="Breadcrumb" class="text-fg-muted text-xs">
    <a href="/supply-chain" class="hover:text-fg hover:underline">← Back to supply-chain events</a>
  </nav>

  {#if data.event.state === 'ok'}
    {@const ev = data.event.data}
    <PageHeader
      title={ev.name}
      description={ev.description || 'Supply-chain event objectives and contributor standings.'}
    />

    <Card label="Event overview" testid="supply-chain-detail-overview">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2">
          <StatusBadge
            tone={ev.is_active ? 'ok' : 'info'}
            label={ev.is_active ? 'Active' : 'Scheduled / Ended'}
          />
          <span class="text-fg-muted font-mono text-xs tabular-nums">
            {formatDate(ev.start_at, true)} – {formatDate(ev.end_at, true)} ({formatCountdown(
              ev.end_at,
            )})
          </span>
        </div>
        <p class="text-fg-secondary text-sm tabular-nums">
          Reward per item: <span class="text-ok font-mono font-semibold"
            >{formatAmount(ev.reward_per_item)}</span
          >
        </p>
      </div>
    </Card>

    <Card title="Objectives" testid="supply-chain-objectives-card">
      {#if ev.objectives.length === 0}
        <div class="mt-3">
          <EmptyState testid="supply-chain-objectives-empty" message="No objectives configured." />
        </div>
      {:else}
        <div class="mt-4 space-y-3">
          {#each ev.objectives as obj (obj.id)}
            <article
              data-testid="supply-chain-objective"
              class="bg-panel space-y-2 border-l-2 p-4 {obj.is_primary
                ? 'border-accent'
                : 'border-rule-strong'}"
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex flex-wrap items-center gap-2">
                  <h3 class="font-display text-fg font-medium">
                    {obj.cargo_names.length > 0
                      ? obj.cargo_names.join(', ')
                      : `Objective #${obj.id}`}
                  </h3>
                  <StatusBadge
                    tone={obj.is_primary ? 'info' : 'neutral'}
                    label={obj.is_primary ? 'Primary' : 'Secondary'}
                  />
                </div>
                <span class="text-fg-muted font-mono text-xs tabular-nums">
                  Weight ×{obj.reward_weight}
                </span>
              </div>

              {#if obj.ceiling !== null && obj.ceiling > 0}
                <div class="bg-sunk h-2">
                  <div
                    class="bg-accent h-2"
                    style={`width:${progressPercent(obj.quantity_fulfilled, obj.ceiling)}%`}
                    role="progressbar"
                    aria-label={`Progress for ${obj.cargo_names.join(', ') || `Objective #${obj.id}`}`}
                    aria-valuemin={0}
                    aria-valuenow={obj.quantity_fulfilled}
                    aria-valuemax={obj.ceiling}
                  ></div>
                </div>
                <p class="text-fg-muted font-mono text-xs tabular-nums">
                  {formatAmount(obj.quantity_fulfilled)} / {formatAmount(obj.ceiling)} fulfilled
                </p>
              {:else}
                <p class="text-fg-muted font-mono text-xs tabular-nums">
                  {formatAmount(obj.quantity_fulfilled)} fulfilled (uncapped)
                </p>
              {/if}
            </article>
          {/each}
        </div>
      {/if}
    </Card>

    <Card title="Contributor Leaderboard" testid="supply-chain-leaderboard-card">
      {#if data.leaderboard.state === 'ok'}
        {#if data.leaderboard.data.length === 0}
          <div class="mt-3">
            <EmptyState
              testid="supply-chain-leaderboard-empty"
              message="No contributions recorded for this event yet."
            />
          </div>
        {:else}
          <div class="mt-4">
            <Table
              caption={`Top contributors for ${ev.name}`}
              testid="supply-chain-leaderboard-table"
            >
              <thead>
                <tr>
                  <th scope="col">Rank</th>
                  <th scope="col">Character</th>
                  <th scope="col">Quantity Delivered</th>
                </tr>
              </thead>
              <tbody>
                {#each data.leaderboard.data as row, index (row.character_id)}
                  <tr data-testid="supply-chain-leaderboard-row">
                    <td class="text-fg-secondary font-mono tabular-nums">#{index + 1}</td>
                    <td class="text-fg font-medium">{row.character_name}</td>
                    <td class="font-mono tabular-nums">{formatAmount(row.total_quantity)}</td>
                  </tr>
                {/each}
              </tbody>
            </Table>
          </div>
        {/if}
      {:else}
        <div class="mt-3">
          <FetchError state="error" status={data.leaderboard.status} resource="event leaderboard" />
        </div>
      {/if}
    </Card>
  {:else}
    <FetchError state="error" status={data.event.status} resource="supply-chain event" />
  {/if}
</section>
