<script lang="ts">
  import FetchError from '$lib/components/FetchError.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import Table from '$lib/components/ui/Table.svelte';
  import { formatAmount, progressPercent } from '$lib/format';
  import type { PageData } from './$types';

  const DAY_OPTIONS = [1, 7, 30, 90] as const;

  let { data }: { data: PageData } = $props();

  function sectorTone(
    fill: number | null,
    starvedSites: number,
  ): 'ok' | 'warn' | 'danger' | 'neutral' {
    if (fill === null) return 'neutral';
    if (starvedSites > 0 && fill < 0.25) return 'danger';
    if (starvedSites > 0 || fill < 0.5) return 'warn';
    return 'ok';
  }
</script>

<svelte:head><title>Economy · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-5xl space-y-6">
  <PageHeader
    title="Economy"
    description="Club economy overview, sector supply health, top contributors, company depots, and loan transparency."
  />

  {#if data.overview.state === 'ok'}
    {@const ov = data.overview.data}
    <div
      class="metric-strip divide-rule divide-y sm:grid-cols-2 lg:grid-cols-5 lg:divide-x lg:divide-y-0"
      data-testid="economy-overview-grid"
    >
      <div class="p-4">
        <p class="text-fg-muted text-xs">Treasury</p>
        <p
          data-testid="economy-treasury-balance"
          class="text-fg mt-1.5 font-mono text-xl font-semibold tabular-nums"
        >
          {formatAmount(ov.treasury_balance)}
        </p>
      </div>
      <div class="p-4">
        <p class="text-fg-muted text-xs">All-time donations</p>
        <p class="text-fg mt-1.5 font-mono text-xl font-semibold tabular-nums">
          {formatAmount(ov.total_donations_all_time)}
        </p>
      </div>
      <div class="p-4">
        <p class="text-fg-muted text-xs">All-time subsidies</p>
        <p class="text-fg mt-1.5 font-mono text-xl font-semibold tabular-nums">
          {formatAmount(ov.total_subsidy_spend_all_time)}
        </p>
      </div>
      <div class="p-4">
        <p class="text-fg-muted text-xs">Active loans</p>
        <p class="text-fg mt-1.5 font-mono text-xl font-semibold tabular-nums">
          {formatAmount(ov.active_loan_count)}
        </p>
      </div>
      <div class="p-4">
        <p class="text-fg-muted text-xs">NPL count</p>
        <p class="text-fg mt-1.5 font-mono text-xl font-semibold tabular-nums">
          {formatAmount(ov.npl_count)}
        </p>
      </div>
    </div>
  {:else}
    <FetchError state="error" status={data.overview.status} resource="economy overview" />
  {/if}

  <Card title="Sector Supply Health" testid="economy-sectors-card">
    {#if data.sectors.state === 'ok'}
      {#if data.sectors.data.length === 0}
        <div class="mt-3">
          <EmptyState
            testid="economy-sectors-empty"
            message="No sector storage metrics available."
          />
        </div>
      {:else}
        <div class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {#each data.sectors.data as sector (sector.sector)}
            {@const fillPct = sector.fill !== null ? Math.round(sector.fill * 100) : null}
            <div
              data-testid="economy-sector-card"
              class="bg-panel space-y-2 border-l-2 p-4 {sector.starved_sites > 0
                ? 'border-warn'
                : 'border-ok'}"
            >
              <div class="flex items-center justify-between gap-2">
                <h3 class="font-display text-fg font-medium capitalize">{sector.sector}</h3>
                <StatusBadge
                  tone={sectorTone(sector.fill, sector.starved_sites)}
                  label={sector.starved_sites > 0 ? `${sector.starved_sites} starved` : 'Healthy'}
                />
              </div>
              <div class="bg-sunk h-2">
                <div
                  class="h-2 {sector.starved_sites > 0 ? 'bg-warn' : 'bg-ok'}"
                  style={`width:${progressPercent(sector.amount, sector.capacity)}%`}
                  role="progressbar"
                  aria-label={`${sector.sector} fill ratio`}
                  aria-valuemin={0}
                  aria-valuenow={sector.amount}
                  aria-valuemax={sector.capacity}
                ></div>
              </div>
              <p class="text-fg-muted font-mono text-xs tabular-nums">
                {formatAmount(sector.amount)} / {formatAmount(sector.capacity)} units
                {#if fillPct !== null}
                  ({fillPct}%)
                {/if}
              </p>
            </div>
          {/each}
        </div>
      {/if}
    {:else}
      <div class="mt-3">
        <FetchError state="error" status={data.sectors.status} resource="sector health" />
      </div>
    {/if}
  </Card>

  <Card testid="economy-contributors-card" label="Top economy contributors">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="card-title mb-0">Supply Contributors ({data.days}d)</h2>
        <p class="text-fg-muted mt-0.5 text-xs">
          Ranked by starvation-weighted delivery impact score.
        </p>
      </div>
      <nav aria-label="Contributor window" class="flex flex-wrap gap-1.5">
        {#each DAY_OPTIONS as option (option)}
          <a
            href={`/economy?days=${option}`}
            aria-current={option === data.days ? 'page' : undefined}
            class="rounded-[2px] border px-2.5 py-1 font-mono text-xs font-medium tabular-nums transition {option ===
            data.days
              ? 'border-accent bg-accent-soft text-accent'
              : 'border-rule bg-panel text-fg-secondary hover:bg-hover hover:text-fg'}"
          >
            {option}d
          </a>
        {/each}
      </nav>
    </div>

    {#if data.contributors.state === 'ok'}
      {#if data.contributors.data.length === 0}
        <div class="mt-4">
          <EmptyState
            testid="economy-contributors-empty"
            message="No contributors in this window."
          />
        </div>
      {:else}
        <div class="mt-4">
          <Table
            caption={`Top economy contributors over ${data.days} days`}
            testid="economy-contributors-table"
          >
            <thead>
              <tr>
                <th scope="col">Rank</th>
                <th scope="col">Character</th>
                <th scope="col">Impact Score</th>
                <th scope="col">Units</th>
                <th scope="col">Payment</th>
              </tr>
            </thead>
            <tbody>
              {#each data.contributors.data as contributor, index (contributor.character_id)}
                <tr data-testid="economy-contributor-row">
                  <td class="text-fg-secondary font-mono tabular-nums">#{index + 1}</td>
                  <td class="text-fg font-medium">{contributor.name}</td>
                  <td class="font-mono tabular-nums">{contributor.score.toFixed(1)}</td>
                  <td class="font-mono tabular-nums">{formatAmount(contributor.units)}</td>
                  <td class="font-mono tabular-nums">{formatAmount(contributor.payment)}</td>
                </tr>
              {/each}
            </tbody>
          </Table>
        </div>
      {/if}
    {:else}
      <div class="mt-4">
        <FetchError state="error" status={data.contributors.status} resource="contributors" />
      </div>
    {/if}
  </Card>

  <Card title="Active Player-Company Depots" testid="economy-depots-card">
    {#if data.depots.state === 'ok'}
      {#if data.depots.data.length === 0}
        <div class="mt-3">
          <EmptyState testid="economy-depots-empty" message="No active company depots synced." />
        </div>
      {:else}
        <div class="mt-4 grid gap-4 md:grid-cols-2">
          {#each data.depots.data as depot (depot.guid)}
            <article
              data-testid="economy-depot-card"
              class="border-rule-strong bg-panel space-y-2.5 border-l-2 p-4"
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <h3 class="font-display text-fg font-medium">{depot.name}</h3>
                <span class="text-fg-muted font-mono text-xs tabular-nums">
                  24h: {formatAmount(depot.units_24h)}u ({depot.deliveries_24h}) · 7d:
                  {formatAmount(depot.units_7d)}u ({depot.deliveries_7d})
                </span>
              </div>
              {#if depot.storages.length === 0}
                <p class="text-fg-muted text-xs">No storage slots reported.</p>
              {:else}
                <ul class="divide-rule text-fg-secondary divide-y text-xs">
                  {#each depot.storages as storage, index (`${storage.cargo}:${storage.kind}:${index}`)}
                    <li class="flex justify-between gap-2 py-1 tabular-nums">
                      <span>{storage.cargo} ({storage.kind})</span>
                      <span class="text-fg font-mono">
                        {formatAmount(storage.amount)}
                        {#if storage.capacity !== null}
                          / {formatAmount(storage.capacity)}
                        {/if}
                      </span>
                    </li>
                  {/each}
                </ul>
              {/if}
            </article>
          {/each}
        </div>
      {/if}
    {:else}
      <div class="mt-3">
        <FetchError state="error" status={data.depots.status} resource="depots" />
      </div>
    {/if}
  </Card>

  <Card title="Non-Performing Loans (Public Transparency)" testid="economy-npl-card">
    {#if data.npl.state === 'ok'}
      {#if data.npl.data.length === 0}
        <div class="mt-3">
          <EmptyState testid="economy-npl-empty" message="No non-performing loans at this time." />
        </div>
      {:else}
        <div class="mt-4">
          <Table caption="Non-performing loans public transparency list" testid="economy-npl-table">
            <thead>
              <tr>
                <th scope="col">Character</th>
                <th scope="col">Loan Balance</th>
                <th scope="col">Repaid</th>
                <th scope="col">Required</th>
                <th scope="col">Period</th>
              </tr>
            </thead>
            <tbody>
              {#each data.npl.data as loan (loan.character_id)}
                <tr data-testid="economy-npl-row">
                  <td class="text-fg font-medium">{loan.character_name}</td>
                  <td class="font-mono tabular-nums">{formatAmount(loan.loan_balance)}</td>
                  <td class="font-mono tabular-nums">{formatAmount(loan.total_repaid_in_period)}</td
                  >
                  <td class="font-mono tabular-nums">{formatAmount(loan.min_required_repayment)}</td
                  >
                  <td class="font-mono tabular-nums">{loan.repayment_period_days}d</td>
                </tr>
              {/each}
            </tbody>
          </Table>
        </div>
      {/if}
    {:else}
      <div class="mt-3">
        <FetchError state="error" status={data.npl.status} resource="non-performing loans" />
      </div>
    {/if}
  </Card>
</section>
