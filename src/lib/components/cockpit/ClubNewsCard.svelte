<script lang="ts">
  import type { CommunityResponse } from '$lib/api/types/social';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import { formatDate } from '$lib/format';

  let { community = null }: { community?: CommunityResponse | null } = $props();
</script>

<section class="card" aria-label="Club news and community" data-testid="cockpit-news-card">
  <div class="flex flex-wrap items-center justify-between gap-2">
    <div class="flex items-center gap-2">
      <h2 class="card-title">Club news</h2>
      {#if community}
        <StatusBadge tone="info">{community.online_count} online</StatusBadge>
        {#if community.active_bounties_count > 0}
          <a href="/community/criminals" class="inline-flex">
            <StatusBadge tone="danger">
              {community.active_bounties_count}
              {community.active_bounties_count === 1 ? 'bounty' : 'bounties'}
            </StatusBadge>
          </a>
        {/if}
      {/if}
    </div>
    <a href="/community" class="text-sm text-sky-300 hover:text-sky-200">Community</a>
  </div>

  {#if !community}
    <p class="mt-3 text-sm text-slate-400">
      Check <a href="/community" class="text-sky-300 hover:text-sky-200">Community</a> for server news,
      driver appreciation, and bounties.
    </p>
  {:else if community.news.length === 0}
    <p class="mt-3 text-sm text-slate-400" data-testid="cockpit-news-empty">
      No active server announcements right now.
    </p>
  {:else}
    <ul class="mt-3 divide-y divide-slate-800">
      {#each community.news.slice(0, 3) as item (item.id)}
        <li class="py-2.5 first:pt-0 last:pb-0" data-testid="cockpit-news-item">
          <div class="flex items-baseline justify-between gap-2">
            <p class="text-sm font-medium text-slate-100">{item.title}</p>
            <span class="shrink-0 text-xs text-slate-400">{formatDate(item.created_at)}</span>
          </div>
          {#if item.body}
            <p class="mt-1 line-clamp-2 text-xs text-slate-400">{item.body}</p>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</section>
