<script lang="ts">
  import { formatAmount, formatDate } from '$lib/format';
  import type { DeliveryOut, DeliveryTotals } from '$lib/types';

  let { deliveries, totals }: { deliveries: DeliveryOut[]; totals?: DeliveryTotals } = $props();

  function routeLabel(delivery: DeliveryOut): string | null {
    if (delivery.sender && delivery.destination) {
      return `${delivery.sender} → ${delivery.destination}`;
    }
    return delivery.destination ?? delivery.sender;
  }
</script>

<section class="card min-w-0" aria-label="Recent deliveries">
  <div class="flex items-baseline justify-between gap-2">
    <h2 class="card-title">Recent deliveries</h2>
    <a href="/deliveries" class="text-sm text-sky-300 hover:text-sky-200">All deliveries</a>
  </div>

  {#if deliveries.length === 0}
    <p class="mt-3 text-sm text-slate-400" data-testid="home-deliveries-empty">
      No deliveries in the last 30 days.
    </p>
  {:else}
    <ul class="mt-3 divide-y divide-slate-800">
      {#each deliveries as delivery, index (delivery.id ?? index)}
        {@const route = routeLabel(delivery)}
        <li class="flex items-start justify-between gap-3 py-2" data-testid="home-delivery-row">
          <div class="min-w-0">
            <p class="flex flex-wrap items-center gap-1.5 text-sm text-slate-200">
              <span>{delivery.cargo}</span>
              <span class="text-slate-400">×{formatAmount(delivery.quantity)}</span>
              {#if delivery.rp_mode}
                <span class="badge" data-testid="rp-badge">RP</span>
              {/if}
            </p>
            <p class="truncate text-xs text-slate-400">
              {#if route}
                {route} ·
              {/if}
              {formatDate(delivery.timestamp)}
            </p>
          </div>
          <div class="shrink-0 text-right">
            <span class="block text-sm font-medium text-emerald-300 tabular-nums">
              +{formatAmount(delivery.payment + delivery.subsidy)}
            </span>
            {#if delivery.subsidy > 0}
              <span class="block text-xs text-slate-400 tabular-nums">
                incl. {formatAmount(delivery.subsidy)} subsidy
              </span>
            {/if}
          </div>
        </li>
      {/each}
    </ul>
    {#if totals && totals.count > deliveries.length}
      <p class="mt-3 text-xs text-slate-400 tabular-nums" data-testid="home-deliveries-truncated">
        Showing latest {deliveries.length} of {formatAmount(totals.count)}
      </p>
    {/if}
  {/if}
</section>
