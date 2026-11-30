<script lang="ts">
  import { formatAmount, formatDate } from '$lib/format';
  import type { DeliveryOut } from '$lib/types';
  import Table from '$lib/components/ui/Table.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';

  let { deliveries }: { deliveries: DeliveryOut[] } = $props();
</script>

{#if deliveries.length === 0}
  <EmptyState testid="deliveries-empty" message="No deliveries in this window." />
{:else}
  <Table caption="Deliveries in this window">
    <thead>
      <tr>
        <th scope="col">Date</th>
        <th scope="col">Cargo</th>
        <th scope="col">Quantity</th>
        <th scope="col">Payment</th>
        <th scope="col">Job</th>
      </tr>
    </thead>
    <tbody>
      {#each deliveries as delivery (delivery.timestamp + delivery.cargo + delivery.quantity)}
        <tr data-testid="delivery-row">
          <td>{formatDate(delivery.timestamp, true)}</td>
          <td>{delivery.cargo}</td>
          <td class="tabular-nums">{formatAmount(delivery.quantity)}</td>
          <td class="tabular-nums">{formatAmount(delivery.payment)}</td>
          <td>{delivery.job_name ?? '—'}</td>
        </tr>
      {/each}
    </tbody>
  </Table>
{/if}
