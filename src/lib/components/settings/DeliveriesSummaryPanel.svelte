<script lang="ts">
  import type { DeliveriesSummaryResponse } from '$lib/api/types/settings';
  import Card from '$lib/components/ui/Card.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import Table from '$lib/components/ui/Table.svelte';
  import { formatAmount, formatDate, progressPercent } from '$lib/format';

  let { summary }: { summary: DeliveriesSummaryResponse } = $props();

  const maxCargoEarnings = $derived(
    summary.by_cargo.reduce((max, row) => Math.max(max, row.total_earnings), 0),
  );
</script>

<div class="space-y-6" data-testid="deliveries-summary-panel">
  <Card title={`Summary · Last ${summary.days} days`} testid="summary-totals-card">
    <dl class="grid gap-4 text-sm sm:grid-cols-5">
      <div>
        <dt class="text-fg-muted">Deliveries</dt>
        <dd class="text-fg mt-0.5 font-mono font-medium tabular-nums">
          {formatAmount(summary.totals.count)}
        </dd>
      </div>
      <div>
        <dt class="text-fg-muted">Quantity</dt>
        <dd class="text-fg mt-0.5 font-mono font-medium tabular-nums">
          {formatAmount(summary.totals.quantity)}
        </dd>
      </div>
      <div>
        <dt class="text-fg-muted">Base payment</dt>
        <dd class="text-fg mt-0.5 font-mono font-medium tabular-nums">
          {formatAmount(summary.totals.payment)}
        </dd>
      </div>
      <div>
        <dt class="text-fg-muted">Subsidies</dt>
        <dd class="text-fg mt-0.5 font-mono font-medium tabular-nums">
          {formatAmount(summary.totals.subsidy)}
        </dd>
      </div>
      <div>
        <dt class="text-fg-muted">Total earnings</dt>
        <dd class="text-ok mt-0.5 font-mono font-semibold tabular-nums">
          {formatAmount(summary.totals.total_earnings)}
        </dd>
      </div>
    </dl>
  </Card>

  <Card title="By Cargo" testid="summary-by-cargo-card">
    {#if summary.by_cargo.length === 0}
      <EmptyState testid="summary-cargo-empty" message="No cargo deliveries in this window." />
    {:else}
      <Table caption="Delivery aggregates by cargo">
        <thead>
          <tr>
            <th scope="col">Cargo</th>
            <th scope="col">Runs</th>
            <th scope="col">Qty</th>
            <th scope="col">Payment</th>
            <th scope="col">Subsidy</th>
            <th scope="col">Total</th>
          </tr>
        </thead>
        <tbody>
          {#each summary.by_cargo as row (row.cargo)}
            <tr data-testid="cargo-summary-row">
              <td class="text-fg font-medium">
                <div>{row.cargo}</div>
                <div class="bg-sunk mt-1 h-1.5 w-32 rounded-[2px]">
                  <div
                    class="bg-accent h-1.5 rounded-[2px]"
                    style={`width:${progressPercent(row.total_earnings, maxCargoEarnings)}%`}
                  ></div>
                </div>
              </td>
              <td class="font-mono tabular-nums">{formatAmount(row.count)}</td>
              <td class="font-mono tabular-nums">{formatAmount(row.quantity)}</td>
              <td class="font-mono tabular-nums">{formatAmount(row.payment)}</td>
              <td class="font-mono tabular-nums">{formatAmount(row.subsidy)}</td>
              <td class="text-ok font-mono font-medium tabular-nums">
                {formatAmount(row.total_earnings)}
              </td>
            </tr>
          {/each}
        </tbody>
      </Table>
    {/if}
  </Card>

  <Card title="By Day (Bangkok Time)" testid="summary-by-day-card">
    {#if summary.by_day.length === 0}
      <EmptyState testid="summary-day-empty" message="No daily delivery data in this window." />
    {:else}
      <Table caption="Delivery aggregates by Bangkok calendar day">
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Runs</th>
            <th scope="col">Qty</th>
            <th scope="col">Payment</th>
            <th scope="col">Subsidy</th>
            <th scope="col">Total</th>
          </tr>
        </thead>
        <tbody>
          {#each summary.by_day as row (row.date)}
            <tr data-testid="day-summary-row">
              <td class="text-fg font-medium">{formatDate(row.date)}</td>
              <td class="font-mono tabular-nums">{formatAmount(row.count)}</td>
              <td class="font-mono tabular-nums">{formatAmount(row.quantity)}</td>
              <td class="font-mono tabular-nums">{formatAmount(row.payment)}</td>
              <td class="font-mono tabular-nums">{formatAmount(row.subsidy)}</td>
              <td class="text-ok font-mono font-medium tabular-nums">
                {formatAmount(row.total_earnings)}
              </td>
            </tr>
          {/each}
        </tbody>
      </Table>
    {/if}
  </Card>
</div>
