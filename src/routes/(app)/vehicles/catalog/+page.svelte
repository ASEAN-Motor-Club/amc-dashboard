<script lang="ts">
  import type { CatalogSortKey } from '$lib/api/types/vehicles';
  import FetchError from '$lib/components/FetchError.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import Table from '$lib/components/ui/Table.svelte';
  import {
    filterCatalog,
    formatCurrency,
    formatMassKg,
  } from '$lib/components/vehicles/vehicleFormat';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  let searchQuery = $state('');
  let vehicleType = $state('all');
  let stockedOnly = $state(false);
  let sortKey = $state<CatalogSortKey>('cost_asc');

  const rawItems = $derived(data.catalog.state === 'ok' ? data.catalog.data.items : []);
  const typeOptions = $derived(
    Array.from(new Set(rawItems.map((item) => item.vehicle_type ?? 'Other'))).sort((a, b) =>
      a.localeCompare(b),
    ),
  );
  const filteredItems = $derived(
    filterCatalog(rawItems, searchQuery, vehicleType, stockedOnly, sortKey),
  );
</script>

<svelte:head><title>Vehicle Catalog · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-5xl space-y-6">
  <div class="flex flex-wrap items-center justify-between gap-2">
    <a href="/vehicles" class="text-accent text-sm hover:underline">← Back to Garage</a>
    <a href="/rentals" class="btn-secondary">Browse Rentals</a>
  </div>

  <PageHeader
    title="Vehicle Catalog"
    description="Dealership pricing, chassis weights, and live server dealership availability."
  />

  {#if data.catalog.state !== 'ok'}
    <FetchError
      state={data.catalog.state === 'error' ? 'error' : data.catalog.state}
      resource="vehicle catalog"
      status={data.catalog.state === 'error' ? data.catalog.status : undefined}
    />
  {:else}
    <Card testid="catalog-filters">
      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label class="block">
          <span class="text-fg-muted block text-xs">Search</span>
          <input
            type="search"
            bind:value={searchQuery}
            placeholder="Model or key..."
            data-testid="catalog-search"
            class="input-field placeholder:text-fg-muted mt-1 w-full text-sm"
          />
        </label>

        <label class="block">
          <span class="text-fg-muted block text-xs">Vehicle type</span>
          <select
            bind:value={vehicleType}
            data-testid="catalog-type-filter"
            class="input-select mt-1 w-full text-sm"
          >
            <option value="all">All types ({rawItems.length})</option>
            {#each typeOptions as opt (opt)}
              <option value={opt}>{opt}</option>
            {/each}
          </select>
        </label>

        <label class="block">
          <span class="text-fg-muted block text-xs">Sort by</span>
          <select
            bind:value={sortKey}
            data-testid="catalog-sort"
            class="input-select mt-1 w-full text-sm"
          >
            <option value="cost_asc">Price: Low to High</option>
            <option value="cost_desc">Price: High to Low</option>
            <option value="label_asc">Name: A to Z</option>
            <option value="mass_desc">Chassis Mass: Heaviest</option>
          </select>
        </label>

        <div class="flex items-end pb-1">
          <label class="text-fg-secondary inline-flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              bind:checked={stockedOnly}
              data-testid="catalog-stocked-only"
              class="border-rule-strong bg-sunk accent-accent h-4 w-4 rounded-[2px]"
            />
            Dealership stocked only
          </label>
        </div>
      </div>
    </Card>

    {#if filteredItems.length === 0}
      <EmptyState testid="catalog-empty" message="No vehicles in the catalog match your filters." />
    {:else}
      <p class="text-fg-muted font-mono text-xs tabular-nums" data-testid="catalog-count">
        Showing {filteredItems.length} of {rawItems.length} vehicles
      </p>

      <Table caption="Vehicle dealership catalog" testid="catalog-table">
        <thead>
          <tr>
            <th>Vehicle</th>
            <th>Key</th>
            <th>Type</th>
            <th>Chassis Mass</th>
            <th>Dealerships</th>
            <th class="text-right">Price</th>
          </tr>
        </thead>
        <tbody>
          {#each filteredItems as item (item.key)}
            <tr data-testid={`catalog-row-${item.key}`}>
              <td class="text-fg font-medium">{item.label}</td>
              <td class="text-fg-muted font-mono text-xs">{item.key}</td>
              <td>
                <StatusBadge tone="neutral" label={item.vehicle_type ?? 'Vehicle'} />
              </td>
              <td class="text-fg-secondary font-mono tabular-nums"
                >{formatMassKg(item.chassis_kg)}</td
              >
              <td>
                {#if item.dealership_count > 0}
                  <StatusBadge
                    tone="ok"
                    label={`${item.dealership_count} location${item.dealership_count === 1 ? '' : 's'}`}
                  />
                {:else}
                  <span class="text-fg-muted text-xs">—</span>
                {/if}
              </td>
              <td class="text-ok text-right font-mono font-medium tabular-nums">
                {formatCurrency(item.cost)}
              </td>
            </tr>
          {/each}
        </tbody>
      </Table>
    {/if}
  {/if}
</section>
