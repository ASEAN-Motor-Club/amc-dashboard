<script lang="ts">
  import { formatAmount, formatDate } from '$lib/format';
  import type { DeliveryOut } from '$lib/types';

  let { deliveries }: { deliveries: DeliveryOut[] } = $props();
</script>

{#if deliveries.length === 0}
  <p
    data-testid="deliveries-empty"
    class="rounded-lg border border-slate-800 p-4 text-sm text-slate-400"
  >
    No deliveries in this window.
  </p>
{:else}
  <div class="overflow-x-auto rounded-xl border border-slate-800">
    <table class="w-full text-left text-sm">
      <thead class="bg-slate-900/60 text-slate-400">
        <tr>
          <th class="p-3">Date</th>
          <th class="p-3">Cargo</th>
          <th class="p-3">Quantity</th>
          <th class="p-3">Payment</th>
          <th class="p-3">Job</th>
        </tr>
      </thead>
      <tbody>
        {#each deliveries as delivery (delivery.timestamp + delivery.cargo + delivery.quantity)}
          <tr data-testid="delivery-row" class="border-t border-slate-800">
            <td class="p-3">{formatDate(delivery.timestamp, true)}</td>
            <td class="p-3">{delivery.cargo}</td>
            <td class="p-3 tabular-nums">{formatAmount(delivery.quantity)}</td>
            <td class="p-3 tabular-nums">{formatAmount(delivery.payment)}</td>
            <td class="p-3">{delivery.job_name ?? '—'}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{/if}
