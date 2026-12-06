<script lang="ts">
  import type { ThankLeaderboardEntry } from '$lib/api/types/social';
  import Card from '$lib/components/ui/Card.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';

  let { entries = [] }: { entries?: ThankLeaderboardEntry[] } = $props();
</script>

<Card title="Top thanked (30 days)" label="Top thanked leaderboard" testid="thanks-leaderboard">
  {#if entries.length === 0}
    <div class="mt-3">
      <EmptyState
        message="No thank-yous recorded in the last 30 days."
        testid="thanks-leaderboard-empty"
      />
    </div>
  {:else}
    <ol class="mt-3 divide-y divide-slate-800">
      {#each entries as entry (entry.rank + ':' + entry.name)}
        <li
          class="flex items-center justify-between gap-3 py-2 text-sm"
          data-testid="thanks-leader-row"
        >
          <div class="flex min-w-0 items-center gap-2.5">
            <span
              class="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-800 text-xs font-semibold text-slate-300 tabular-nums"
            >
              {entry.rank}
            </span>
            <span class="truncate font-medium text-slate-100">{entry.name}</span>
          </div>
          <span class="shrink-0 text-xs font-medium text-sky-300 tabular-nums">
            {entry.thanks_30d}
            {entry.thanks_30d === 1 ? 'thank' : 'thanks'}
          </span>
        </li>
      {/each}
    </ol>
  {/if}
</Card>
