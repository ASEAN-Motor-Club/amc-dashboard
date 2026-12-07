<script lang="ts">
  import type { RadioQueuedSong } from '$lib/api/types/radio';
  import Card from '$lib/components/ui/Card.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';

  let { queue = [] }: { queue?: RadioQueuedSong[] } = $props();

  function safeUrl(url: string | null | undefined): string | null {
    if (!url) return null;
    return url.startsWith('https://') || url.startsWith('http://') ? url : null;
  }
</script>

<Card testid="queued-songs-card" label="Up Next Queue">
  <div class="flex items-center justify-between gap-3">
    <h2 class="card-title">Up Next · Queue</h2>
    <span class="text-fg-muted font-mono text-xs" data-testid="queued-songs-count">
      {queue.length}
      {queue.length === 1 ? 'track' : 'tracks'}
    </span>
  </div>

  {#if queue.length === 0}
    <div class="mt-3">
      <EmptyState
        testid="queued-songs-empty"
        message="The queue is empty right now. Request a song below to line it up next."
      />
    </div>
  {:else}
    <ol class="divide-rule mt-3 divide-y" data-testid="queued-songs-list">
      {#each queue as item, index (`${item.position}-${index}-${item.song_title}`)}
        {@const href = safeUrl(item.song_url)}
        {@const pos = item.position || index + 1}
        <li class="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0">
          <span
            class="bg-surface-muted text-fg-muted mt-0.5 inline-flex h-5 min-w-6 shrink-0 items-center justify-center rounded px-1.5 font-mono text-xs font-medium"
          >
            #{pos}
          </span>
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
              Requested by {item.requester_name || 'Listener'}
            </p>
          </div>
        </li>
      {/each}
    </ol>
  {/if}
</Card>
