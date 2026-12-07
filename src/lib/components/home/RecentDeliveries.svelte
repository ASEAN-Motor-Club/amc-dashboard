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
    <a href="/deliveries" class="text-accent hover:text-accent-hover text-sm">All deliveries</a>
  </div>

  {#if deliveries.length === 0}
    <p class="text-fg-muted mt-3 text-sm" data-testid="home-deliveries-empty">
      No deliveries in the last 30 days.
    </p>
  {:else}
    <ul class="divide-rule mt-3 divide-y">
      {#each deliveries as delivery, index (delivery.id ?? index)}
        {@const route = routeLabel(delivery)}
        <li class="flex items-start justify-between gap-3 py-2" data-testid="home-delivery-row">
          <div class="min-w-0">
            <p class="text-fg flex flex-wrap items-center gap-1.5 text-sm">
              <span>{delivery.cargo}</span>
              <span class="text-fg-muted font-mono">×{formatAmount(delivery.quantity)}</span>
              {#if delivery.rp_mode}
                <span class="badge" data-testid="rp-badge">RP</span>
              {/if}
            </p>
            <p class="text-fg-muted truncate text-xs">
              {#if route}
                {route} ·
              {/if}
              {formatDate(delivery.timestamp)}
            </p>
          </div>
          <div class="shrink-0 text-right">
            <span class="text-ok block font-mono text-sm font-medium tabular-nums">
              +{formatAmount(delivery.payment + delivery.subsidy)}
            </span>
            {#if delivery.subsidy > 0}
              <span class="text-fg-muted block font-mono text-xs tabular-nums">
                incl. {formatAmount(delivery.subsidy)} subsidy
              </span>
            {/if}
          </div>
        </li>
      {/each}
    </ul>
    {#if totals && totals.count > deliveries.length}
      <p class="text-fg-muted mt-3 text-xs tabular-nums" data-testid="home-deliveries-truncated">
        Showing latest {deliveries.length} of {formatAmount(totals.count)}
      </p>
    {/if}
  {/if}
</section>
