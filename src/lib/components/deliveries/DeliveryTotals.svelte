<script lang="ts">
  import { DELIVERY_DAY_OPTIONS } from '$lib/deliveries';
  import { formatAmount } from '$lib/format';
  import type { DeliveryTotals as Totals } from '$lib/types';

  let { totals, days, seriesDays }: { totals: Totals; days: number; seriesDays?: number } =
    $props();
</script>

<section aria-label="Delivery totals" class="card">
  <div class="flex flex-wrap items-center justify-between gap-3">
    <h2 class="text-lg font-semibold">Last {days} days</h2>
    <nav aria-label="Delivery window" class="flex flex-wrap gap-2">
      {#each DELIVERY_DAY_OPTIONS as option (option)}
        <a
          href={`/deliveries?days=${option}${seriesDays !== undefined ? `&series=${seriesDays}` : ''}`}
          data-testid="range-link"
          aria-current={option === days ? 'page' : undefined}
          class="rounded-md border border-slate-700 px-2.5 py-1 text-xs font-medium {option === days
            ? 'bg-slate-700 text-slate-50'
            : 'text-slate-300 hover:bg-slate-800'}"
        >
          {option} days
        </a>
      {/each}
    </nav>
  </div>

  <dl class="mt-4 grid gap-4 text-sm sm:grid-cols-4">
    <div>
      <dt class="text-slate-400">Deliveries</dt>
      <dd data-testid="delivery-total-count" class="mt-0.5 font-medium tabular-nums">
        {formatAmount(totals.count)}
      </dd>
    </div>
    <div>
      <dt class="text-slate-400">Gross payment</dt>
      <dd data-testid="delivery-total-payment" class="mt-0.5 font-medium tabular-nums">
        {formatAmount(totals.payment)}
      </dd>
    </div>
    <div>
      <dt class="text-slate-400">Subsidy</dt>
      <dd data-testid="delivery-total-subsidy" class="mt-0.5 font-medium tabular-nums">
        {formatAmount(totals.subsidy)}
      </dd>
    </div>
    <div>
      <dt class="text-slate-400">Quantity</dt>
      <dd data-testid="delivery-total-quantity" class="mt-0.5 font-medium tabular-nums">
        {formatAmount(totals.quantity)}
      </dd>
    </div>
  </dl>
</section>
