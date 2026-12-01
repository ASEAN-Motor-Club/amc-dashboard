<script lang="ts">
  import { formatAmount, formatDate } from '$lib/format';
  import type { DeliveryOut } from '$lib/types';

  let { deliveries }: { deliveries: DeliveryOut[] } = $props();
</script>

<section class="card" aria-label="Recent deliveries">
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
      {#each deliveries as delivery (delivery.timestamp + delivery.cargo)}
        <li class="flex items-start justify-between gap-3 py-2" data-testid="home-delivery-row">
          <div class="min-w-0">
            <p class="truncate text-sm text-slate-200">
              {delivery.cargo}
              <span class="text-slate-500">×{formatAmount(delivery.quantity)}</span>
            </p>
            <p class="truncate text-xs text-slate-400">
              {#if delivery.destination}
                {delivery.destination} ·
              {/if}
              {formatDate(delivery.timestamp)}
            </p>
          </div>
          <span class="shrink-0 text-sm font-medium text-emerald-300 tabular-nums">
            +{formatAmount(delivery.payment + delivery.subsidy)}
          </span>
        </li>
      {/each}
    </ul>
  {/if}
</section>
