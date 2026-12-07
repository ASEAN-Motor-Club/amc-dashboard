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
    <a href="/community" class="btn-secondary"> ← Back to Community </a>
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
        class="border-danger bg-danger-soft text-fg border-l-[3px] p-4"
        role="alert"
        data-testid="caller-wanted-alert"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p class="text-danger text-xs font-semibold">Active wanted flag</p>
            <p class="mt-1 text-lg font-semibold">
              {formatWantedStars(board.caller.active_wanted.stars)}
              <span class="text-fg-secondary ml-2 font-mono text-sm font-normal">
                (${formatAmount(board.caller.active_wanted.bounty)} bounty ·
                {Math.round(board.caller.active_wanted.wanted_remaining)}s heat)
              </span>
            </p>
          </div>
          <StatusBadge tone="danger">Police pursuing</StatusBadge>
        </div>
      </div>
    {/if}

    <div
      class="metric-strip divide-rule grid-cols-2 divide-x divide-y lg:grid-cols-4 lg:divide-y-0"
      data-testid="criminals-summary"
    >
      <div class="p-4">
        <p class="text-fg-muted text-xs">Active bounties</p>
        <p class="font-display text-danger mt-1 text-2xl font-semibold tabular-nums">
          {formatAmount(board.active_bounties.length)}
        </p>
        <p class="text-fg-muted mt-1 font-mono text-xs">
          ${formatAmount(board.total_active_bounty)} total pool
        </p>
      </div>

      <div class="p-4">
        <p class="text-fg-muted text-xs">Current boss</p>
        <p class="font-display text-warn mt-1 truncate text-xl font-semibold">
          {board.boss ? board.boss.name : 'None'}
        </p>
        <p class="text-fg-muted mt-1 font-mono text-xs">
          {board.boss
            ? `C${board.boss.criminal_level} · $${formatAmount(board.boss.criminal_score)}`
            : 'No criminal record yet'}
        </p>
      </div>

      <div class="p-4">
        <p class="text-fg-muted text-xs">Your standing</p>
        <p class="font-display text-fg mt-1 text-2xl font-semibold tabular-nums">
          {#if board.caller.criminal_score > 0}
            C{board.caller.criminal_level}
          {:else}
            Clean
          {/if}
        </p>
        <p class="text-fg-muted mt-1 font-mono text-xs">
          {#if board.caller.rank}
            Rank #{board.caller.rank} · ${formatAmount(board.caller.criminal_score)}
          {:else}
            No criminal score
          {/if}
        </p>
      </div>

      <div class="p-4">
        <p class="text-fg-muted text-xs">Boss cut</p>
        <p
          class="font-display text-fg mt-1 text-2xl font-semibold tabular-nums"
          data-testid="criminals-boss-cut"
        >
          {#if board.caller.is_boss}
            Collector
          {:else}
            {board.boss_cut_percent}%
          {/if}
        </p>
        <p class="text-fg-muted mt-1 text-xs">
          {#if board.caller.is_boss}
            You receive the boss cut
          {:else if board.caller.criminal_score > 0}
            Paid to boss on illicit runs
          {:else}
            5%–20% by criminal level
          {/if}
        </p>
      </div>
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
          <ul class="divide-rule mt-3 divide-y">
            {#each board.active_bounties as entry (entry.name)}
              <li
                class="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                data-testid="active-bounty-row"
              >
                <div class="min-w-0">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="text-warn text-sm" aria-label="{entry.stars} stars">
                      {formatWantedStars(entry.stars)}
                    </span>
                    <span class="text-fg truncate text-sm font-semibold">
                      {entry.name}
                    </span>
                    {#if entry.is_self}
                      <StatusBadge tone="warn">You</StatusBadge>
                    {/if}
                    <StatusBadge tone={entry.online ? 'ok' : 'neutral'}>
                      {entry.online ? 'Online' : 'Offline'}
                    </StatusBadge>
                  </div>
                  <p class="text-fg-muted mt-0.5 text-xs">
                    {Math.round(entry.wanted_remaining)}s heat remaining
                    {#if entry.origin}
                      · {entry.origin.replaceAll('_', ' ')}
                    {/if}
                  </p>
                </div>
                <span class="text-ok shrink-0 font-mono text-sm font-semibold tabular-nums">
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
          <ol class="divide-rule mt-3 divide-y">
            {#each board.leaderboard as row (row.rank + ':' + row.name)}
              <li
                class="flex items-center justify-between gap-3 py-2.5 text-sm"
                data-testid="criminal-leader-row"
              >
                <div class="flex min-w-0 items-center gap-2">
                  <span
                    class="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] font-mono text-xs font-semibold tabular-nums {row.is_boss
                      ? 'bg-warn-soft text-warn'
                      : 'bg-panel text-fg-secondary'}"
                  >
                    {row.rank}
                  </span>
                  <span class="text-fg truncate font-medium">{row.name}</span>
                  {#if row.is_boss}
                    <StatusBadge tone="warn">Boss</StatusBadge>
                  {/if}
                  {#if row.is_self}
                    <StatusBadge tone="info">You</StatusBadge>
                  {/if}
                </div>
                <div class="shrink-0 text-right font-mono tabular-nums">
                  <span class="text-ok font-medium">${formatAmount(row.criminal_score)}</span>
                  <span class="text-fg-muted ml-1.5 text-xs">C{row.criminal_level}</span>
                </div>
              </li>
            {/each}
          </ol>
        {/if}
      </Card>
    </div>

    <Card title="Wanted risk ladder" label="Wanted trigger risk ladder" testid="risk-ladder-card">
      <p class="text-fg-muted mt-1 text-xs">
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
                <td class="text-fg font-medium">{tier.label}</td>
                <td class="text-fg-secondary tabular-nums">
                  <div class="flex items-center gap-3">
                    <div class="bg-sunk h-1.5 w-28 overflow-hidden rounded-[2px]">
                      <div
                        class="h-full {tier.guaranteed ? 'bg-danger' : 'bg-warn'}"
                        style="width: {Math.min(100, Math.round(tier.chance * 100))}%"
                      ></div>
                    </div>
                    <span class="font-mono">{tier.guaranteed ? '100%' : `${tier.percent}%`}</span>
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
