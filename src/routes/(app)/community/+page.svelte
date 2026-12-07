<script lang="ts">
  import CharacterScope from '$lib/components/CharacterScope.svelte';
  import FetchError from '$lib/components/FetchError.svelte';
  import ThankDriverForm from '$lib/components/social/ThankDriverForm.svelte';
  import ThanksLeaderboard from '$lib/components/social/ThanksLeaderboard.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import { formatAmount, formatDate } from '$lib/format';
  import type { ActionData, PageData } from './$types';

  let { data, form = null }: { data: PageData; form?: ActionData | null } = $props();

  const community = $derived(data.community.state === 'ok' ? data.community.data : null);
  const thanks = $derived(data.thanks.state === 'ok' ? data.thanks.data : null);

  const characterGuid = $derived(
    thanks?.character_guid ?? community?.character_guid ?? data.selectedCharacter?.guid ?? null,
  );
  const characterName = $derived(
    thanks?.character_name ?? community?.character_name ?? data.selectedCharacter?.name ?? null,
  );

  const received30d = $derived(thanks?.received_30d ?? community?.my_thanks.received_30d ?? 0);
  const given30d = $derived(thanks?.given_30d ?? community?.my_thanks.given_30d ?? 0);
  const leaderboard = $derived(thanks?.leaderboard_30d ?? community?.top_thanked ?? []);
  const isOnline = $derived(data.presence?.online ?? null);
</script>

<svelte:head><title>Community · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-5xl space-y-6">
  <div class="flex flex-wrap items-start justify-between gap-4">
    <PageHeader
      title="Community"
      description="Club news, driver thank-yous, appreciation leaderboard, and active bounties."
    />
    <div class="flex flex-wrap items-center gap-2">
      <a
        href="/community/criminals"
        data-testid="community-criminals-link"
        class="border-danger bg-danger-soft text-danger inline-flex items-center gap-2 rounded-[2px] border-l-2 px-3 py-2 text-sm font-medium transition hover:opacity-85"
      >
        <span>Criminal Board</span>
        {#if community && community.active_bounties_count > 0}
          <StatusBadge tone="danger">{community.active_bounties_count} wanted</StatusBadge>
        {/if}
      </a>
      <a href="/credits" class="btn-secondary"> Credits </a>
    </div>
  </div>

  <div class="flex flex-wrap items-center gap-3">
    <CharacterScope {characterGuid} {characterName} />
    <StatusBadge
      testid="community-online-badge"
      tone={isOnline === true ? 'ok' : 'warn'}
      label={isOnline === true
        ? 'Online in game'
        : isOnline === false
          ? 'Offline — join server to thank'
          : 'Presence unavailable'}
    />
  </div>

  {#if data.community.state !== 'ok' && data.thanks.state !== 'ok'}
    <FetchError
      state={data.community.state === 'error' ? 'error' : data.community.state}
      resource="community hub"
      status={data.community.state === 'error' ? data.community.status : undefined}
    />
  {:else}
    <div
      class="metric-strip divide-rule grid-cols-2 divide-x divide-y sm:grid-cols-4 sm:divide-y-0"
      data-testid="community-stats"
    >
      <div class="p-4">
        <p class="text-fg-muted text-xs">Thanks received</p>
        <p
          class="font-display text-fg mt-1 text-2xl font-semibold tabular-nums"
          data-testid="thanks-received-30d"
        >
          {formatAmount(received30d)}
        </p>
        <p class="text-fg-muted mt-1 text-xs">last 30 days</p>
      </div>
      <div class="p-4">
        <p class="text-fg-muted text-xs">Thanks given</p>
        <p
          class="font-display text-fg mt-1 text-2xl font-semibold tabular-nums"
          data-testid="thanks-given-30d"
        >
          {formatAmount(given30d)}
        </p>
        <p class="text-fg-muted mt-1 text-xs">last 30 days</p>
      </div>
      <div class="p-4">
        <p class="text-fg-muted text-xs">Online now</p>
        <p class="font-display text-fg mt-1 text-2xl font-semibold tabular-nums">
          {community ? formatAmount(community.online_count) : '—'}
        </p>
        <p class="text-fg-muted mt-1 text-xs">drivers in game</p>
      </div>
      <a href="/community/criminals" class="hover:bg-hover block p-4 transition">
        <p class="text-fg-muted text-xs">Active bounties</p>
        <p class="font-display text-danger mt-1 text-2xl font-semibold tabular-nums">
          {community ? formatAmount(community.active_bounties_count) : '—'}
        </p>
        <p class="text-accent mt-1 text-xs">Open criminal board →</p>
      </a>
    </div>

    <div class="grid gap-6 lg:grid-cols-2">
      <ThankDriverForm
        onlineRecipients={thanks?.online_recipients ?? []}
        {characterName}
        online={isOnline === true}
        {form}
      />

      <ThanksLeaderboard entries={leaderboard} />
    </div>

    <div class="grid gap-6 lg:grid-cols-2">
      <Card title="Server news" label="Server news" testid="community-news">
        {#if !community}
          <p class="text-fg-muted mt-3 text-sm">News feed unavailable.</p>
        {:else if community.news.length === 0}
          <div class="mt-3">
            <EmptyState
              message="No active server announcements at the moment."
              testid="community-news-empty"
            />
          </div>
        {:else}
          <ul class="divide-rule mt-3 divide-y">
            {#each community.news as item (item.id)}
              <li class="py-3 first:pt-0 last:pb-0" data-testid="community-news-item">
                <div class="flex items-baseline justify-between gap-2">
                  <h3 class="text-fg text-sm font-semibold">{item.title}</h3>
                  <span class="text-fg-muted shrink-0 font-mono text-xs"
                    >{formatDate(item.created_at)}</span
                  >
                </div>
                {#if item.body}
                  <p class="text-fg-secondary mt-1 text-sm whitespace-pre-line">{item.body}</p>
                {/if}
              </li>
            {/each}
          </ul>
        {/if}
      </Card>

      <Card
        title="Recent appreciation"
        label="Recent appreciation"
        testid="community-recent-thanks"
      >
        {#if thanks && thanks.recent.length > 0}
          <ul class="divide-rule mt-3 divide-y">
            {#each thanks.recent.slice(0, 10) as row (row.id)}
              <li
                class="flex items-center justify-between gap-3 py-2.5 text-sm"
                data-testid="thanks-history-row"
              >
                <div class="min-w-0">
                  <div class="flex flex-wrap items-center gap-1.5">
                    <StatusBadge tone={row.direction === 'received' ? 'ok' : 'info'}>
                      {row.direction === 'received' ? 'Received' : 'Given'}
                    </StatusBadge>
                    <span class="text-fg-secondary truncate">
                      {row.direction === 'received'
                        ? `From ${row.sender_name}`
                        : `To ${row.recipient_name}`}
                    </span>
                  </div>
                </div>
                <span class="text-fg-muted shrink-0 font-mono text-xs">
                  {formatDate(row.timestamp, true)}
                </span>
              </li>
            {/each}
          </ul>
        {:else if community && community.recent_thanks.length > 0}
          <ul class="divide-rule mt-3 divide-y">
            {#each community.recent_thanks as row (row.id)}
              <li class="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span class="text-fg-secondary truncate">
                  <span class="text-fg font-medium">{row.sender_name}</span> thanked
                  <span class="text-accent font-medium">{row.recipient_name}</span>
                </span>
                <span class="text-fg-muted shrink-0 font-mono text-xs">
                  {formatDate(row.timestamp, true)}
                </span>
              </li>
            {/each}
          </ul>
        {:else}
          <div class="mt-3">
            <EmptyState
              message="No recent thank-yous in the last 30 days."
              testid="community-recent-thanks-empty"
            />
          </div>
        {/if}
      </Card>
    </div>
  {/if}
</section>
