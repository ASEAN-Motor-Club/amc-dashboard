<script lang="ts">
  import { govBarHeight } from '$lib/gov';
  import { formatAmount } from '$lib/format';
  import type { GovMonth } from '$lib/types';

  let { monthly }: { monthly: GovMonth[] } = $props();
  const max = $derived(Math.max(0, ...monthly.map((m) => m.contribution)));
</script>

<div class="flex h-40 items-end gap-1" data-testid="gov-chart">
  {#each monthly as month (month.month)}
    <div
      data-testid="gov-bar"
      title={`${month.month}: ${formatAmount(month.contribution)}`}
      class="min-w-1 flex-1 rounded-t bg-emerald-600"
      style={`height:${govBarHeight(month.contribution, max)}px`}
    ></div>
  {/each}
</div>
