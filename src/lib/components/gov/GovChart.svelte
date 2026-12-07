<script lang="ts">
  import { govBarHeight } from '$lib/gov';
  import { formatAmount } from '$lib/format';
  import type { GovMonth } from '$lib/types';

  let {
    monthly,
    label = 'Monthly government contributions',
  }: { monthly: GovMonth[]; label?: string } = $props();
  const max = $derived(Math.max(0, ...monthly.map((m) => m.contribution)));
</script>

<div class="space-y-2">
  <div
    class="border-rule flex h-40 items-end gap-1 border-b pb-px"
    data-testid="gov-chart"
    role="img"
    aria-label={label}
  >
    {#each monthly as month (month.month)}
      <div
        data-testid="gov-bar"
        aria-hidden="true"
        title={`${month.month}: ${formatAmount(month.contribution)}`}
        class="min-w-1 flex-1 rounded-t-[2px]"
        style={`height:${govBarHeight(month.contribution, max)}px;background-color:var(--ok)`}
      ></div>
    {/each}
  </div>

  {#if monthly.length === 0}
    <p data-testid="gov-chart-empty" class="state-empty">No contribution history yet.</p>
  {:else}
    <!-- Screen-reader fallback for the bar chart. -->
    <table class="sr-only" data-testid="gov-chart-data">
      <caption>{label}</caption>
      <thead>
        <tr>
          <th scope="col">Month</th>
          <th scope="col">Contribution</th>
        </tr>
      </thead>
      <tbody>
        {#each monthly as month (month.month)}
          <tr>
            <td>{month.month}</td>
            <td>{formatAmount(month.contribution)}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/if}
</div>
