<script lang="ts">
  import type { RadioRecentRequest } from '$lib/api/types/radio';
  import Card from '$lib/components/ui/Card.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';

  let { requests = [] }: { requests: RadioRecentRequest[] } = $props();

  function safeUrl(url: string | null | undefined): string | null {
    if (!url) return null;
    return url.startsWith('https://') || url.startsWith('http://') ? url : null;
  }

  function formatTimestamp(iso: string | null | undefined): string {
    if (!iso) return '';
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) return '';
    const diffMs = Date.now() - parsed.getTime();
    const mins = Math.floor(diffMs / 60_000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  }
</script>

<Card title="Recent Requests &amp; Queue History" testid="request-history-card">
  {#if requests.length === 0}
    <div class="mt-3">
      <EmptyState
        testid="request-history-empty"
        message="No recent requests yet. Request a track above to kick off the queue."
      />
    </div>
  {:else}
    <ul class="divide-rule mt-3 divide-y" data-testid="request-history-list">
      {#each requests as item, index (`${item.id ?? 'row'}-${index}-${item.song_title}`)}
        {@const href = safeUrl(item.song_url)}
        {@const ago = formatTimestamp(item.requested_at)}
        <li class="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
          <div class="min-w-0 flex-1">
            {#if href}
              <a
                {href}
                target="_blank"
                rel="noopener noreferrer"
                class="text-fg hover:text-accent block truncate text-sm font-medium"
                title={item.song_title}
              >
                {item.song_title}
              </a>
            {:else}
              <p class="text-fg truncate text-sm font-medium" title={item.song_title}>
                {item.song_title}
              </p>
            {/if}
            <p class="text-fg-muted mt-0.5 text-xs">
              {item.requester_name || 'Listener'}
              {#if ago}
                <span aria-hidden="true">·</span> {ago}
              {/if}
            </p>
          </div>
        </li>
      {/each}
    </ul>
  {/if}
</Card>
