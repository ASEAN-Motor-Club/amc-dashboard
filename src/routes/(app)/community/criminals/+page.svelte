<script lang="ts">
  import CharacterScope from '$lib/components/CharacterScope.svelte';
  import FetchError from '$lib/components/FetchError.svelte';
  import { formatWantedStars, riskTierTone } from '$lib/components/social/socialHelpers';
  import Card from '$lib/components/ui/Card.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import Table from '$lib/components/ui/Table.svelte';
  import { formatAmount } from '$lib/format';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  const board = $derived(data.board.state === 'ok' ? data.board.data : null);
</script>

<svelte:head><title>Criminals · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-5xl space-y-6">
  <div class="flex flex-wrap items-start justify-between gap-4">
    <PageHeader
      title="Criminal Board"
      description="Active wanted bounties, boss cut rate, top criminal leaderboard, and illicit delivery risk ladder."
    />
    <a
      href="/community"
      class="rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-200 transition hover:border-slate-500 hover:text-white"
    >
      ← Back to Community
    </a>
  </div>

  {#if data.board.state !== 'ok'}
    <FetchError
      state={data.board.state === 'error' ? 'error' : data.board.state}
      resource="criminal board"
      status={data.board.state === 'error' ? data.board.status : undefined}
    />
  {:else if board}
    <CharacterScope
      characterGuid={board.caller.character_guid}
      characterName={board.caller.character_name}
    />

    {#if board.caller.is_wanted && board.caller.active_wanted}
      <div
        class="rounded-xl border border-rose-700 bg-rose-950/40 p-4 text-rose-100"
        role="alert"
        data-testid="caller-wanted-alert"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p class="text-xs font-semibold tracking-wider text-rose-300 uppercase">
              Active Wanted Flag
            </p>
            <p class="mt-1 text-lg font-semibold">
              {formatWantedStars(board.caller.active_wanted.stars)}
              <span class="ml-2 text-sm font-normal text-rose-200">
                (${formatAmount(board.caller.active_wanted.bounty)} bounty ·
                {Math.round(board.caller.active_wanted.wanted_remaining)}s heat)
              </span>
            </p>
          </div>
          <StatusBadge tone="danger">Police pursuing</StatusBadge>
        </div>
      </div>
    {/if}

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4" data-testid="criminals-summary">
      <Card>
        <p class="text-xs tracking-wide text-slate-400 uppercase">Active bounties</p>
        <p class="mt-2 text-2xl font-semibold text-rose-300 tabular-nums">
          {formatAmount(board.active_bounties.length)}
        </p>
        <p class="mt-1 text-xs text-slate-400">
          ${formatAmount(board.total_active_bounty)} total pool
        </p>
      </Card>

      <Card>
        <p class="text-xs tracking-wide text-slate-400 uppercase">Current boss</p>
        <p class="mt-2 truncate text-xl font-semibold text-amber-300">
          {board.boss ? board.boss.name : 'None'}
        </p>
        <p class="mt-1 text-xs text-slate-400">
          {board.boss
            ? `C${board.boss.criminal_level} · $${formatAmount(board.boss.criminal_score)}`
            : 'No criminal record yet'}
        </p>
      </Card>

      <Card>
        <p class="text-xs tracking-wide text-slate-400 uppercase">Your standing</p>
        <p class="mt-2 text-2xl font-semibold tabular-nums">
          {#if board.caller.criminal_score > 0}
            C{board.caller.criminal_level}
          {:else}
            Clean
          {/if}
        </p>
        <p class="mt-1 text-xs text-slate-400">
          {#if board.caller.rank}
            Rank #{board.caller.rank} · ${formatAmount(board.caller.criminal_score)}
          {:else}
            No criminal score
          {/if}
        </p>
      </Card>

      <Card>
        <p class="text-xs tracking-wide text-slate-400 uppercase">Boss cut</p>
        <p class="mt-2 text-2xl font-semibold tabular-nums" data-testid="criminals-boss-cut">
          {#if board.caller.is_boss}
            Collector
          {:else}
            {board.boss_cut_percent}%
          {/if}
        </p>
        <p class="mt-1 text-xs text-slate-400">
          {#if board.caller.is_boss}
            You receive the boss cut
          {:else if board.caller.criminal_score > 0}
            Paid to boss on illicit runs
          {:else}
            5%–20% by criminal level
          {/if}
        </p>
      </Card>
    </div>

    <div class="grid gap-6 lg:grid-cols-2">
      <Card title="Active bounties" label="Active bounties" testid="active-bounties-card">
        {#if board.active_bounties.length === 0}
          <div class="mt-3">
            <EmptyState
              message="No active wanted suspects right now."
              testid="active-bounties-empty"
            />
          </div>
        {:else}
          <ul class="mt-3 divide-y divide-slate-800">
            {#each board.active_bounties as entry (entry.name)}
              <li
                class="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                data-testid="active-bounty-row"
              >
                <div class="min-w-0">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="text-sm text-amber-300" aria-label="{entry.stars} stars">
                      {formatWantedStars(entry.stars)}
                    </span>
                    <span class="truncate text-sm font-semibold text-slate-100">
                      {entry.name}
                    </span>
                    {#if entry.is_self}
                      <StatusBadge tone="warn">You</StatusBadge>
                    {/if}
                    <StatusBadge tone={entry.online ? 'ok' : 'neutral'}>
                      {entry.online ? 'Online' : 'Offline'}
                    </StatusBadge>
                  </div>
                  <p class="mt-0.5 text-xs text-slate-400">
                    {Math.round(entry.wanted_remaining)}s heat remaining
                    {#if entry.origin}
                      · {entry.origin.replaceAll('_', ' ')}
                    {/if}
                  </p>
                </div>
                <span class="shrink-0 text-sm font-semibold text-emerald-300 tabular-nums">
                  {entry.bounty > 0 ? `$${formatAmount(entry.bounty)}` : 'No bounty'}
                </span>
              </li>
            {/each}
          </ul>
        {/if}
      </Card>

      <Card title="Top 10 criminals" label="Criminal leaderboard" testid="criminal-leaderboard">
        {#if board.leaderboard.length === 0}
          <div class="mt-3">
            <EmptyState message="No criminal records yet." testid="criminal-leaderboard-empty" />
          </div>
        {:else}
          <ol class="mt-3 divide-y divide-slate-800">
            {#each board.leaderboard as row (row.rank + ':' + row.name)}
              <li
                class="flex items-center justify-between gap-3 py-2.5 text-sm"
                data-testid="criminal-leader-row"
              >
                <div class="flex min-w-0 items-center gap-2">
                  <span
                    class="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums {row.is_boss
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-slate-800 text-slate-300'}"
                  >
                    {row.rank}
                  </span>
                  <span class="truncate font-medium text-slate-100">{row.name}</span>
                  {#if row.is_boss}
                    <StatusBadge tone="warn">BOSS</StatusBadge>
                  {/if}
                  {#if row.is_self}
                    <StatusBadge tone="info">You</StatusBadge>
                  {/if}
                </div>
                <div class="shrink-0 text-right tabular-nums">
                  <span class="font-medium text-emerald-300"
                    >${formatAmount(row.criminal_score)}</span
                  >
                  <span class="ml-1.5 text-xs text-slate-400">C{row.criminal_level}</span>
                </div>
              </li>
            {/each}
          </ol>
        {/if}
      </Card>
    </div>

    <Card title="Wanted risk ladder" label="Wanted trigger risk ladder" testid="risk-ladder-card">
      <p class="mt-1 text-xs text-slate-400">
        Chance per illicit delivery to trigger a Wanted flag for your current score (with no cop
        within 1km). Criminal score decays with a 7-day half-life after 48h without illicit runs;
        arrests confiscate the issued bounty from it.
      </p>
      <div class="mt-3">
        <Table caption="Wanted trigger chance by delivery value" testid="risk-ladder-table">
          <thead>
            <tr>
              <th>Delivery payout</th>
              <th>Trigger chance</th>
              <th class="text-right">Risk level</th>
            </tr>
          </thead>
          <tbody>
            {#each board.risk_ladder as tier (tier.pay)}
              <tr data-testid="risk-ladder-row">
                <td class="font-medium text-slate-100">{tier.label}</td>
                <td class="text-slate-300 tabular-nums">
                  <div class="flex items-center gap-3">
                    <div class="h-1.5 w-28 overflow-hidden rounded-full bg-slate-800">
                      <div
                        class="h-full rounded-full {tier.guaranteed
                          ? 'bg-rose-500'
                          : 'bg-amber-400'}"
                        style="width: {Math.min(100, Math.round(tier.chance * 100))}%"
                      ></div>
                    </div>
                    <span>{tier.guaranteed ? '100%' : `${tier.percent}%`}</span>
                  </div>
                </td>
                <td class="text-right">
                  <StatusBadge tone={riskTierTone(tier.chance, tier.guaranteed)}>
                    {tier.guaranteed ? 'Guaranteed' : `${tier.percent}%`}
                  </StatusBadge>
                </td>
              </tr>
            {/each}
          </tbody>
        </Table>
      </div>
    </Card>
  {/if}
</section>
