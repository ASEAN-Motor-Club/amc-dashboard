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
    <ul class="mt-3 divide-y divide-slate-800/80" data-testid="top-liked-list">
      {#each tracks as track, idx (`${idx}-${track.song_title}`)}
        <li class="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
          <div class="flex min-w-0 flex-1 items-center gap-2.5">
            <span class="w-5 shrink-0 text-xs font-semibold text-slate-500 tabular-nums">
              #{idx + 1}
            </span>
            <button
              type="button"
              onclick={() => onSelectTrack?.(track.song_title)}
              title={`Prefill request with "${track.song_title}"`}
              data-testid="top-liked-prefill"
              class="min-w-0 flex-1 truncate text-left text-sm font-medium text-slate-200 transition hover:text-sky-300"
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
