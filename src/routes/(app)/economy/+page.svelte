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
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-5" data-testid="economy-overview-grid">
      <Card label="Treasury balance">
        <p class="text-xs tracking-wide text-slate-400 uppercase">Treasury</p>
        <p data-testid="economy-treasury-balance" class="mt-2 text-xl font-semibold tabular-nums">
          {formatAmount(ov.treasury_balance)}
        </p>
      </Card>
      <Card label="All-time donations">
        <p class="text-xs tracking-wide text-slate-400 uppercase">All-Time Donations</p>
        <p class="mt-2 text-xl font-semibold tabular-nums">
          {formatAmount(ov.total_donations_all_time)}
        </p>
      </Card>
      <Card label="All-time subsidies">
        <p class="text-xs tracking-wide text-slate-400 uppercase">All-Time Subsidies</p>
        <p class="mt-2 text-xl font-semibold tabular-nums">
          {formatAmount(ov.total_subsidy_spend_all_time)}
        </p>
      </Card>
      <Card label="Active loans">
        <p class="text-xs tracking-wide text-slate-400 uppercase">Active Loans</p>
        <p class="mt-2 text-xl font-semibold tabular-nums">
          {formatAmount(ov.active_loan_count)}
        </p>
      </Card>
      <Card label="Non-performing loans">
        <p class="text-xs tracking-wide text-slate-400 uppercase">NPL Count</p>
        <p class="mt-2 text-xl font-semibold tabular-nums">
          {formatAmount(ov.npl_count)}
        </p>
      </Card>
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
              class="space-y-2 rounded-lg border border-slate-800 bg-slate-950/60 p-4"
            >
              <div class="flex items-center justify-between gap-2">
                <h3 class="font-medium capitalize">{sector.sector}</h3>
                <StatusBadge
                  tone={sectorTone(sector.fill, sector.starved_sites)}
                  label={sector.starved_sites > 0 ? `${sector.starved_sites} starved` : 'Healthy'}
                />
              </div>
              <div class="h-2 rounded bg-slate-800">
                <div
                  class="h-2 rounded {sector.starved_sites > 0 ? 'bg-amber-400' : 'bg-emerald-500'}"
                  style={`width:${progressPercent(sector.amount, sector.capacity)}%`}
                  role="progressbar"
                  aria-label={`${sector.sector} fill ratio`}
                  aria-valuemin={0}
                  aria-valuenow={sector.amount}
                  aria-valuemax={sector.capacity}
                ></div>
              </div>
              <p class="text-xs text-slate-400 tabular-nums">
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
        <h2 class="card-title">Supply Contributors ({data.days}d)</h2>
        <p class="mt-0.5 text-xs text-slate-400">
          Ranked by starvation-weighted delivery impact score.
        </p>
      </div>
      <nav aria-label="Contributor window" class="flex flex-wrap gap-1.5">
        {#each DAY_OPTIONS as option (option)}
          <a
            href={`/economy?days=${option}`}
            aria-current={option === data.days ? 'page' : undefined}
            class="rounded-md border border-slate-700 px-2.5 py-1 text-xs font-medium {option ===
            data.days
              ? 'bg-slate-700 text-slate-50'
              : 'text-slate-300 hover:bg-slate-800'}"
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
                  <td class="tabular-nums">#{index + 1}</td>
                  <td>{contributor.name}</td>
                  <td class="tabular-nums">{contributor.score.toFixed(1)}</td>
                  <td class="tabular-nums">{formatAmount(contributor.units)}</td>
                  <td class="tabular-nums">{formatAmount(contributor.payment)}</td>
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
              class="space-y-2.5 rounded-lg border border-slate-800 bg-slate-950/60 p-4"
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <h3 class="font-medium">{depot.name}</h3>
                <span class="text-xs text-slate-400 tabular-nums">
                  24h: {formatAmount(depot.units_24h)}u ({depot.deliveries_24h}) · 7d:
                  {formatAmount(depot.units_7d)}u ({depot.deliveries_7d})
                </span>
              </div>
              {#if depot.storages.length === 0}
                <p class="text-xs text-slate-400">No storage slots reported.</p>
              {:else}
                <ul class="space-y-1 text-xs text-slate-300">
                  {#each depot.storages as storage, index (`${storage.cargo}:${storage.kind}:${index}`)}
                    <li class="flex justify-between gap-2 tabular-nums">
                      <span>{storage.cargo} ({storage.kind})</span>
                      <span>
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
                  <td>{loan.character_name}</td>
                  <td class="tabular-nums">{formatAmount(loan.loan_balance)}</td>
                  <td class="tabular-nums">{formatAmount(loan.total_repaid_in_period)}</td>
                  <td class="tabular-nums">{formatAmount(loan.min_required_repayment)}</td>
                  <td class="tabular-nums">{loan.repayment_period_days}d</td>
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
