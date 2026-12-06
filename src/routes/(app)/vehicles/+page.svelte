<script lang="ts">
  import { enhance } from '$app/forms';
  import type { SubmitFunction } from '@sveltejs/kit';
  import type { VehicleFilterScope, VehicleSummary } from '$lib/api/types/vehicles';
  import CharacterScope from '$lib/components/CharacterScope.svelte';
  import FetchError from '$lib/components/FetchError.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import ConfirmModal from '$lib/components/ui/ConfirmModal.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import VehicleBadges from '$lib/components/vehicles/VehicleBadges.svelte';
  import {
    filterVehicles,
    formatCurrency,
    vehicleDisplayName,
    vehicleErrorMessage,
    vehicleModelLabel,
  } from '$lib/components/vehicles/vehicleFormat';
  import type { ActionData, PageData } from './$types';

  let { data, form = null }: { data: PageData; form?: ActionData | null } = $props();

  let searchQuery = $state('');
  let scope = $state<VehicleFilterScope>('all');
  let busyId = $state<number | null>(null);
  let despawnTarget = $state<VehicleSummary | null>(null);
  let despawnModalOpen = $state(false);
  let despawnFormEl: HTMLFormElement | undefined = $state();
  let unlistTarget = $state<VehicleSummary | null>(null);
  let unlistModalOpen = $state(false);
  let unlistFormEl: HTMLFormElement | undefined = $state();

  const allVehicles = $derived(data.vehicles.state === 'ok' ? data.vehicles.data.items : []);
  const filteredVehicles = $derived(filterVehicles(allVehicles, searchQuery, scope));
  const companyCount = $derived(allVehicles.filter((v) => v.is_company).length);
  const rentalCount = $derived(allVehicles.filter((v) => v.rental).length);
  const fleetValue = $derived(allVehicles.reduce((sum, v) => sum + (v.cost ?? 0), 0));

  const isOnline = $derived(data.presence.state === 'ok' ? data.presence.data.online : null);

  const onActionSubmit: SubmitFunction = ({ formData }) => {
    const rawId = formData.get('vehicle_id');
    busyId = typeof rawId === 'string' ? Number.parseInt(rawId, 10) : null;
    return async ({ update }) => {
      try {
        await update();
      } finally {
        busyId = null;
        despawnModalOpen = false;
        despawnTarget = null;
        unlistModalOpen = false;
        unlistTarget = null;
      }
    };
  };

  function openDespawnModal(vehicle: VehicleSummary): void {
    despawnTarget = vehicle;
    despawnModalOpen = true;
  }

  function confirmDespawn(): void {
    despawnFormEl?.requestSubmit();
  }

  function openUnlistModal(vehicle: VehicleSummary): void {
    unlistTarget = vehicle;
    unlistModalOpen = true;
  }

  function confirmUnlist(): void {
    unlistFormEl?.requestSubmit();
  }
</script>

<svelte:head><title>Garage · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-5xl space-y-6">
  <div class="flex flex-wrap items-start justify-between gap-4">
    <div>
      <PageHeader
        title="Garage & Fleet"
        description="Owned personal vehicles and managed company fleet."
      />
      <div class="flex flex-wrap items-center gap-3">
        <CharacterScope
          characterGuid={data.vehicles.state === 'ok'
            ? data.vehicles.data.character_guid
            : (data.selectedCharacter?.guid ?? null)}
          characterName={data.vehicles.state === 'ok'
            ? (data.vehicles.data.character_name ?? data.selectedCharacter?.name ?? null)
            : (data.selectedCharacter?.name ?? null)}
        />
        <StatusBadge
          testid="garage-online-badge"
          tone={isOnline === true ? 'ok' : 'warn'}
          label={isOnline === true
            ? 'Online in game'
            : isOnline === false
              ? 'Offline'
              : 'Presence unavailable'}
        />
      </div>
    </div>

    <nav aria-label="Garage shortcuts" class="flex flex-wrap gap-2">
      <a
        href="/vehicles/catalog"
        class="rounded-md border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-700"
      >
        Dealership Catalog
      </a>
      <a
        href="/rentals"
        class="rounded-md border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-700"
      >
        Rentals
      </a>
      <a
        href="/decals"
        class="rounded-md border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-700"
      >
        Saved Decals
      </a>
    </nav>
  </div>

  {#if form?.error}
    <p role="alert" data-testid="vehicles-action-error" class="state-error">
      {vehicleErrorMessage(form.error)}
    </p>
  {:else if form?.success}
    <p
      role="status"
      data-testid="vehicles-action-success"
      class="rounded-md border border-emerald-900 bg-emerald-950/40 px-4 py-2.5 text-sm text-emerald-200"
    >
      {#if form.action === 'toggleRental'}
        Vehicle #{form.vehicleId} {form.rental ? 'listed for rental' : 'removed from rentals'}.
      {:else if form.action === 'despawn'}
        Despawn command sent for vehicle #{form.vehicleId}.
      {/if}
    </p>
  {/if}

  {#if data.vehicles.state !== 'ok'}
    <FetchError
      state={data.vehicles.state === 'error' ? 'error' : data.vehicles.state}
      resource="vehicles"
      status={data.vehicles.state === 'error' ? data.vehicles.status : undefined}
    />
  {:else}
    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Card testid="garage-kpi-total">
        <p class="text-xs text-slate-400 uppercase">Registered Vehicles</p>
        <p class="mt-1 text-2xl font-semibold text-slate-100 tabular-nums">{allVehicles.length}</p>
      </Card>
      <Card testid="garage-kpi-company">
        <p class="text-xs text-slate-400 uppercase">Company Fleet</p>
        <p class="mt-1 text-2xl font-semibold text-sky-300 tabular-nums">{companyCount}</p>
      </Card>
      <Card testid="garage-kpi-rentals">
        <p class="text-xs text-slate-400 uppercase">Active Rentals</p>
        <p class="mt-1 text-2xl font-semibold text-emerald-300 tabular-nums">{rentalCount}</p>
      </Card>
      <Card testid="garage-kpi-value">
        <p class="text-xs text-slate-400 uppercase">Catalog Value</p>
        <p class="mt-1 text-2xl font-semibold text-slate-100 tabular-nums">
          {formatCurrency(fleetValue)}
        </p>
      </Card>
    </div>

    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap gap-1.5" role="group" aria-label="Filter vehicles">
        {#each [{ id: 'all', label: `All (${allVehicles.length})` }, { id: 'personal', label: `Personal (${allVehicles.length - companyCount})` }, { id: 'company', label: `Company (${companyCount})` }, { id: 'rental', label: `Rentals (${rentalCount})` }] as filterOption (filterOption.id)}
          <button
            type="button"
            data-testid={`vehicles-filter-${filterOption.id}`}
            onclick={() => (scope = filterOption.id as VehicleFilterScope)}
            class="rounded-md border px-3 py-1.5 text-xs font-medium transition {scope ===
            filterOption.id
              ? 'border-sky-500/60 bg-sky-500/15 text-sky-200'
              : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:bg-slate-800'}"
          >
            {filterOption.label}
          </button>
        {/each}
      </div>

      <label class="w-full sm:w-64">
        <span class="sr-only">Search vehicles</span>
        <input
          type="search"
          bind:value={searchQuery}
          placeholder="Search model, alias, company..."
          data-testid="vehicles-search"
          class="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100 placeholder:text-slate-500"
        />
      </label>
    </div>

    {#if allVehicles.length === 0}
      <EmptyState
        testid="vehicles-empty"
        message="No registered vehicles yet. Drive your vehicle in game to register it to your garage."
      />
    {:else if filteredVehicles.length === 0}
      <EmptyState
        testid="vehicles-filter-empty"
        message="No vehicles match your current search or filter."
      />
    {:else}
      <div class="grid gap-4 md:grid-cols-2" data-testid="vehicles-list">
        {#each filteredVehicles as vehicle (vehicle.id)}
          <Card testid={`vehicle-card-${vehicle.id}`}>
            <div class="flex h-full flex-col justify-between gap-4">
              <div class="space-y-2.5">
                <div class="flex items-start justify-between gap-3">
                  <div>
                    <a
                      href={`/vehicles/${vehicle.id}`}
                      class="text-lg font-semibold text-slate-100 hover:text-sky-300 hover:underline"
                    >
                      {vehicleDisplayName(vehicle)}
                    </a>
                    <p class="text-xs text-slate-400">
                      {#if vehicle.alias}
                        {vehicleModelLabel(vehicle)} ·
                      {/if}
                      Reg #{vehicle.id}
                      {#if vehicle.vehicle_id}
                        · In-game #{vehicle.vehicle_id}
                      {/if}
                    </p>
                  </div>
                  {#if vehicle.cost !== null && vehicle.cost !== undefined}
                    <span
                      class="shrink-0 font-mono text-xs font-medium text-slate-300 tabular-nums"
                    >
                      {formatCurrency(vehicle.cost)}
                    </span>
                  {/if}
                </div>

                <VehicleBadges {vehicle} />

                <div class="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
                  <span>{vehicle.parts_count ?? 0} saved parts</span>
                  {#if vehicle.owner_name}
                    <span>Driver: {vehicle.owner_name}</span>
                  {/if}
                </div>
              </div>

              <div
                class="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3"
              >
                <a
                  href={`/vehicles/${vehicle.id}`}
                  data-testid={`vehicle-inspect-${vehicle.id}`}
                  class="rounded-md border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
                >
                  Inspect & Parts
                </a>

                <div class="flex flex-wrap items-center gap-2">
                  {#if vehicle.rental}
                    <button
                      type="button"
                      data-testid={`vehicle-rental-toggle-${vehicle.id}`}
                      disabled={busyId !== null}
                      onclick={() => openUnlistModal(vehicle)}
                      class="rounded-md border border-amber-700/70 bg-amber-950/50 px-2.5 py-1.5 text-xs font-medium text-amber-200 transition hover:bg-amber-900/50 disabled:opacity-50"
                    >
                      {busyId === vehicle.id ? 'Saving…' : 'Unlist Rental'}
                    </button>
                  {:else}
                    <form method="post" action="?/toggleRental" use:enhance={onActionSubmit}>
                      <input type="hidden" name="vehicle_id" value={vehicle.id} />
                      <input type="hidden" name="rental" value="true" />
                      <button
                        type="submit"
                        data-testid={`vehicle-rental-toggle-${vehicle.id}`}
                        disabled={busyId !== null}
                        class="rounded-md border border-emerald-700/70 bg-emerald-950/50 px-2.5 py-1.5 text-xs font-medium text-emerald-200 transition hover:bg-emerald-900/50 disabled:opacity-50"
                      >
                        {busyId === vehicle.id ? 'Saving…' : 'List Rental'}
                      </button>
                    </form>
                  {/if}

                  <button
                    type="button"
                    data-testid={`vehicle-despawn-btn-${vehicle.id}`}
                    disabled={busyId !== null || isOnline !== true}
                    title={isOnline !== true
                      ? 'Must be online in game to despawn a vehicle'
                      : 'Despawn active vehicle in game'}
                    onclick={() => openDespawnModal(vehicle)}
                    class="rounded-md border border-rose-800/70 bg-rose-950/50 px-2.5 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-900/60 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Despawn
                  </button>
                </div>
              </div>
            </div>
          </Card>
        {/each}
      </div>
    {/if}
  {/if}

  <form
    bind:this={despawnFormEl}
    method="post"
    action="?/despawn"
    class="hidden"
    use:enhance={onActionSubmit}
  >
    <input type="hidden" name="vehicle_id" value={despawnTarget?.id ?? ''} />
  </form>

  <ConfirmModal
    bind:open={despawnModalOpen}
    title={despawnTarget ? `Despawn ${vehicleDisplayName(despawnTarget)}?` : 'Despawn vehicle?'}
    description="This sends an immediate in-game despawn command for your active vehicle (and removes any spawned rental copy if listed)."
    confirmLabel="Despawn Vehicle"
    tone="danger"
    busy={busyId !== null}
    onConfirm={confirmDespawn}
  />

  <form
    bind:this={unlistFormEl}
    method="post"
    action="?/toggleRental"
    class="hidden"
    use:enhance={onActionSubmit}
  >
    <input type="hidden" name="vehicle_id" value={unlistTarget?.id ?? ''} />
    <input type="hidden" name="rental" value="false" />
  </form>

  <ConfirmModal
    bind:open={unlistModalOpen}
    title={unlistTarget ? `Unlist ${vehicleDisplayName(unlistTarget)}?` : 'Unlist rental?'}
    description="This removes the vehicle from community rentals and despawns any active rental copy."
    confirmLabel="Unlist Rental"
    tone="danger"
    busy={busyId !== null}
    onConfirm={confirmUnlist}
  />
</section>
