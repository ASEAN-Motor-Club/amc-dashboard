<script lang="ts">
  import { DELIVERY_DAY_OPTIONS } from '$lib/deliveries';
  import { formatAmount } from '$lib/format';
  import type { DeliveryTotals as Totals } from '$lib/types';

  let { totals, days, seriesDays }: { totals: Totals; days: number; seriesDays?: number } =
    $props();
</script>

<section aria-label="Delivery totals" class="card">
  <div class="flex flex-wrap items-center justify-between gap-3">
    <h2 class="font-display text-fg text-lg font-semibold">Last {days} days</h2>
    <nav aria-label="Delivery window" class="flex flex-wrap gap-2">
      {#each DELIVERY_DAY_OPTIONS as option (option)}
        <a
          href={`/deliveries?days=${option}${seriesDays !== undefined ? `&series=${seriesDays}` : ''}`}
          data-testid="range-link"
          aria-current={option === days ? 'page' : undefined}
          class="rounded-[2px] border px-2.5 py-1 font-mono text-xs font-medium transition {option ===
          days
            ? 'border-accent bg-accent-soft text-accent'
            : 'border-rule bg-panel text-fg-secondary hover:bg-hover hover:text-fg'}"
        >
          {option} days
        </a>
      {/each}
    </nav>
  </div>

  <dl class="metric-strip divide-rule mt-4 divide-y sm:grid-cols-4 sm:divide-x sm:divide-y-0">
    <div class="px-4 py-3">
      <dt class="text-fg-muted text-xs">Deliveries</dt>
      <dd
        data-testid="delivery-total-count"
        class="text-fg mt-1 font-mono text-lg font-semibold tabular-nums"
      >
        {formatAmount(totals.count)}
      </dd>
    </div>
    <div class="px-4 py-3">
      <dt class="text-fg-muted text-xs">Gross payment</dt>
      <dd
        data-testid="delivery-total-payment"
        class="text-fg mt-1 font-mono text-lg font-semibold tabular-nums"
      >
        {formatAmount(totals.payment)}
      </dd>
    </div>
    <div class="px-4 py-3">
      <dt class="text-fg-muted text-xs">Subsidy</dt>
      <dd
        data-testid="delivery-total-subsidy"
        class="text-fg mt-1 font-mono text-lg font-semibold tabular-nums"
      >
        {formatAmount(totals.subsidy)}
      </dd>
    </div>
    <div class="px-4 py-3">
      <dt class="text-fg-muted text-xs">Quantity</dt>
      <dd
        data-testid="delivery-total-quantity"
        class="text-fg mt-1 font-mono text-lg font-semibold tabular-nums"
      >
        {formatAmount(totals.quantity)}
      </dd>
    </div>
  </dl>
</section>
