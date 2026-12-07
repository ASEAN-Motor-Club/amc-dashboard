<script lang="ts">
  import { formatAmount, formatDate } from '$lib/format';
  import type { DeliveryOut, DeliveryTotals } from '$lib/types';
  import Table from '$lib/components/ui/Table.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';

  let { deliveries, totals }: { deliveries: DeliveryOut[]; totals?: DeliveryTotals } = $props();

  function routeLabel(delivery: DeliveryOut): string {
    if (delivery.sender && delivery.destination) {
      return `${delivery.sender} → ${delivery.destination}`;
    }
    return delivery.destination ?? delivery.sender ?? '—';
  }
</script>

{#if deliveries.length === 0}
  <EmptyState testid="deliveries-empty" message="No deliveries in this window." />
{:else}
  <div class="space-y-3">
    <Table caption="Deliveries in this window">
      <thead>
        <tr>
          <th scope="col">Date</th>
          <th scope="col">Cargo</th>
          <th scope="col">Route</th>
          <th scope="col">Quantity</th>
          <th scope="col">Payment</th>
          <th scope="col">Subsidy</th>
          <th scope="col">Job</th>
        </tr>
      </thead>
      <tbody>
        {#each deliveries as delivery, index (delivery.id ?? index)}
          <tr data-testid="delivery-row">
            <td class="font-mono whitespace-nowrap tabular-nums"
              >{formatDate(delivery.timestamp, true)}</td
            >
            <td>
              <span class="inline-flex flex-wrap items-center gap-1.5">
                <span>{delivery.cargo}</span>
                {#if delivery.rp_mode}
                  <span class="badge" data-testid="rp-badge">RP</span>
                {/if}
              </span>
            </td>
            <td class="text-fg-secondary">{routeLabel(delivery)}</td>
            <td class="font-mono tabular-nums">{formatAmount(delivery.quantity)}</td>
            <td class="font-mono tabular-nums">{formatAmount(delivery.payment)}</td>
            <td class="font-mono tabular-nums">{formatAmount(delivery.subsidy)}</td>
            <td>{delivery.job_name ?? '—'}</td>
          </tr>
        {/each}
      </tbody>
    </Table>
    {#if totals && totals.count > deliveries.length}
      <p class="text-fg-muted font-mono text-xs tabular-nums" data-testid="deliveries-truncated">
        Showing latest {deliveries.length} of {formatAmount(totals.count)}
      </p>
    {/if}
  </div>
{/if}
