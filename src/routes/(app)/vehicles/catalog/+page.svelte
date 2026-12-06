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
    <a href="/vehicles" class="text-sm text-sky-300 hover:underline">← Back to Garage</a>
    <a
      href="/rentals"
      class="rounded-md border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-700"
    >
      Browse Rentals
    </a>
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
          <span class="block text-xs text-slate-400">Search</span>
          <input
            type="search"
            bind:value={searchQuery}
            placeholder="Model or key..."
            data-testid="catalog-search"
            class="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100 placeholder:text-slate-500"
          />
        </label>

        <label class="block">
          <span class="block text-xs text-slate-400">Vehicle Type</span>
          <select
            bind:value={vehicleType}
            data-testid="catalog-type-filter"
            class="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100"
          >
            <option value="all">All types ({rawItems.length})</option>
            {#each typeOptions as opt (opt)}
              <option value={opt}>{opt}</option>
            {/each}
          </select>
        </label>

        <label class="block">
          <span class="block text-xs text-slate-400">Sort By</span>
          <select
            bind:value={sortKey}
            data-testid="catalog-sort"
            class="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100"
          >
            <option value="cost_asc">Price: Low to High</option>
            <option value="cost_desc">Price: High to Low</option>
            <option value="label_asc">Name: A to Z</option>
            <option value="mass_desc">Chassis Mass: Heaviest</option>
          </select>
        </label>

        <div class="flex items-end pb-1">
          <label class="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-300">
            <input
              type="checkbox"
              bind:checked={stockedOnly}
              data-testid="catalog-stocked-only"
              class="h-4 w-4 rounded border-slate-700 bg-slate-950 text-sky-500"
            />
            Dealership stocked only
          </label>
        </div>
      </div>
    </Card>

    {#if filteredItems.length === 0}
      <EmptyState testid="catalog-empty" message="No vehicles in the catalog match your filters." />
    {:else}
      <p class="text-xs text-slate-400 tabular-nums" data-testid="catalog-count">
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
              <td class="font-medium text-slate-100">{item.label}</td>
              <td class="font-mono text-xs text-slate-400">{item.key}</td>
              <td>
                <StatusBadge tone="neutral" label={item.vehicle_type ?? 'Vehicle'} />
              </td>
              <td class="text-slate-300 tabular-nums">{formatMassKg(item.chassis_kg)}</td>
              <td>
                {#if item.dealership_count > 0}
                  <StatusBadge
                    tone="ok"
                    label={`${item.dealership_count} location${item.dealership_count === 1 ? '' : 's'}`}
                  />
                {:else}
                  <span class="text-xs text-slate-500">—</span>
                {/if}
              </td>
              <td class="text-right font-mono font-medium text-emerald-300 tabular-nums">
                {formatCurrency(item.cost)}
              </td>
            </tr>
          {/each}
        </tbody>
      </Table>
    {/if}
  {/if}
</section>
