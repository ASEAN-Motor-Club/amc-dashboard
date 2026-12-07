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
    <a href="/community" class="text-accent hover:text-accent-hover text-sm">Community</a>
  </div>

  {#if !community}
    <p class="text-fg-muted mt-3 text-sm">
      Check <a href="/community" class="text-accent hover:text-accent-hover">Community</a> for server
      news, driver appreciation, and bounties.
    </p>
  {:else if community.news.length === 0}
    <p class="text-fg-muted mt-3 text-sm" data-testid="cockpit-news-empty">
      No active server announcements right now.
    </p>
  {:else}
    <ul class="divide-rule mt-3 divide-y">
      {#each community.news.slice(0, 3) as item (item.id)}
        <li class="py-2.5 first:pt-0 last:pb-0" data-testid="cockpit-news-item">
          <div class="flex items-baseline justify-between gap-2">
            <p class="text-fg text-sm font-medium">{item.title}</p>
            <span class="text-fg-muted shrink-0 font-mono text-xs">
              {formatDate(item.created_at)}
            </span>
          </div>
          {#if item.body}
            <p class="text-fg-muted mt-1 line-clamp-2 text-xs">{item.body}</p>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</section>
