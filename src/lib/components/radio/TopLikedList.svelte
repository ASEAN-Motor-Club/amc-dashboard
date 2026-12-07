<script lang="ts">
  import type { RadioTopLikedTrack } from '$lib/api/types/radio';
  import Card from '$lib/components/ui/Card.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';

  let {
    tracks = [],
    onSelectTrack,
  }: {
    tracks: RadioTopLikedTrack[];
    onSelectTrack?: (title: string) => void;
  } = $props();
</script>

<Card title="Top Liked Tracks" testid="top-liked-card">
  {#if tracks.length === 0}
    <div class="mt-3">
      <EmptyState
        testid="top-liked-empty"
        message="No liked tracks yet. Hit Like on a track while it plays."
      />
    </div>
  {:else}
    <ul class="divide-rule mt-3 divide-y" data-testid="top-liked-list">
      {#each tracks as track, idx (`${idx}-${track.song_title}`)}
        <li class="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
          <div class="flex min-w-0 flex-1 items-center gap-2.5">
            <span class="text-fg-muted w-5 shrink-0 font-mono text-xs font-semibold tabular-nums">
              #{idx + 1}
            </span>
            <button
              type="button"
              onclick={() => onSelectTrack?.(track.song_title)}
              title={`Prefill request with "${track.song_title}"`}
              data-testid="top-liked-prefill"
              class="text-fg hover:text-accent min-w-0 flex-1 truncate text-left text-sm font-medium transition"
            >
              {track.song_title}
            </button>
          </div>
          <StatusBadge tone="ok">
            ♥ {track.like_count}
          </StatusBadge>
        </li>
      {/each}
    </ul>
  {/if}
</Card>
