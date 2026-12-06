<script lang="ts">
  import { enhance } from '$app/forms';
  import { goto } from '$app/navigation';
  import type { SubmitFunction } from '@sveltejs/kit';
  import type { RentalsTabId, VehicleSummary } from '$lib/api/types/vehicles';
  import CharacterScope from '$lib/components/CharacterScope.svelte';
  import FetchError from '$lib/components/FetchError.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import ConfirmModal from '$lib/components/ui/ConfirmModal.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import Tabs, { type TabItem } from '$lib/components/ui/Tabs.svelte';
  import VehicleBadges from '$lib/components/vehicles/VehicleBadges.svelte';
  import {
    filterVehicles,
    formatCurrency,
    parseRentalsTab,
    vehicleDisplayName,
    vehicleErrorMessage,
    vehicleModelLabel,
  } from '$lib/components/vehicles/vehicleFormat';
  import type { ActionData, PageData } from './$types';

  let { data, form = null }: { data: PageData; form?: ActionData | null } = $props();

  let activeTab = $derived<RentalsTabId>(parseRentalsTab(data.tab));
  let searchQuery = $state('');
  let busyId = $state<number | null>(null);
  let unlistTarget = $state<VehicleSummary | null>(null);
  let unlistOpen = $state(false);
  let unlistFormEl: HTMLFormElement | undefined = $state();

  const ownRentals = $derived(data.rentals.state === 'ok' ? data.rentals.data.own : []);
  const marketRentals = $derived(data.rentals.state === 'ok' ? data.rentals.data.market : []);
  const activeItems = $derived(activeTab === 'own' ? ownRentals : marketRentals);
  const filteredItems = $derived(filterVehicles(activeItems, searchQuery, 'all'));
  const isOnline = $derived(data.presence.state === 'ok' ? data.presence.data.online : null);

  const tabs: TabItem[] = $derived([
    { id: 'market', label: `Community Market (${marketRentals.length})` },
    { id: 'own', label: `My Listed Rentals (${ownRentals.length})` },
  ]);

  function handleTabChange(id: string): void {
    const nextTab = parseRentalsTab(id);
    activeTab = nextTab;
    void goto(`?tab=${nextTab}`, { replaceState: true, keepFocus: true, noScroll: true });
  }

  const onActionSubmit: SubmitFunction = ({ formData }) => {
    const rawId = formData.get('vehicle_id');
    busyId = typeof rawId === 'string' ? Number.parseInt(rawId, 10) : null;
    return async ({ update }) => {
      try {
        await update();
      } finally {
        busyId = null;
        unlistOpen = false;
        unlistTarget = null;
      }
    };
  };

  function promptUnlist(vehicle: VehicleSummary): void {
    unlistTarget = vehicle;
    unlistOpen = true;
  }
</script>

<svelte:head><title>Rentals · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-5xl space-y-6">
  <div class="flex flex-wrap items-start justify-between gap-4">
    <div>
      <PageHeader
        title="Vehicle Rentals"
        description="Spawn community rental vehicles in game or manage your own listed fleet."
      />
      <div class="flex flex-wrap items-center gap-3">
        <CharacterScope
          characterGuid={data.rentals.state === 'ok'
            ? (data.rentals.data.character_guid ?? data.selectedCharacter?.guid ?? null)
            : (data.selectedCharacter?.guid ?? null)}
          characterName={data.rentals.state === 'ok'
            ? (data.rentals.data.character_name ?? data.selectedCharacter?.name ?? null)
            : (data.selectedCharacter?.name ?? null)}
        />
        <StatusBadge
          testid="rentals-online-badge"
          tone={isOnline === true ? 'ok' : 'warn'}
          label={isOnline === true
            ? 'Online — ready to spawn'
            : isOnline === false
              ? 'Offline — join server to spawn'
              : 'Presence unavailable — online required'}
        />
      </div>
    </div>

    <a
      href="/vehicles"
      class="rounded-md border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-700"
    >
      ← Garage
    </a>
  </div>

  {#if form?.error}
    <p role="alert" data-testid="rentals-action-error" class="state-error">
      {vehicleErrorMessage(form.error)}
    </p>
  {:else if form?.success}
    <p
      role="status"
      data-testid="rentals-action-success"
      class="rounded-md border border-emerald-900 bg-emerald-950/40 px-4 py-2.5 text-sm text-emerald-200"
    >
      {#if form.action === 'rent'}
        Rental vehicle #{form.vehicleId} spawned at your character's location.
      {:else if form.action === 'toggleRental'}
        Rental listing updated for vehicle #{form.vehicleId}.
      {/if}
    </p>
  {/if}

  {#if data.rentals.state !== 'ok'}
    <FetchError
      state={data.rentals.state === 'error' ? 'error' : data.rentals.state}
      resource="rentals"
      status={data.rentals.state === 'error' ? data.rentals.status : undefined}
    />
  {:else}
    <div class="flex flex-wrap items-center justify-between gap-3">
      <Tabs {tabs} bind:activeTab label="Rental sections" onChange={handleTabChange} />

      <label class="w-full sm:w-64">
        <span class="sr-only">Search rentals</span>
        <input
          type="search"
          bind:value={searchQuery}
          placeholder="Search model, owner, company..."
          data-testid="rentals-search"
          class="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100 placeholder:text-slate-500"
        />
      </label>
    </div>

    {#if activeItems.length === 0}
      <EmptyState
        testid={activeTab === 'own' ? 'rentals-own-empty' : 'rentals-market-empty'}
        message={activeTab === 'own'
          ? 'You have no vehicles listed for rental. List one from your Garage.'
          : 'No community rental vehicles are listed right now.'}
      />
    {:else if filteredItems.length === 0}
      <EmptyState testid="rentals-filter-empty" message="No rentals match your search query." />
    {:else}
      <div class="grid gap-4 md:grid-cols-2" data-testid="rentals-list">
        {#each filteredItems as vehicle (vehicle.id)}
          <Card testid={`rental-card-${vehicle.id}`}>
            <div class="flex h-full flex-col justify-between gap-4">
              <div class="space-y-2.5">
                <div class="flex items-start justify-between gap-3">
                  <div>
                    <h2 class="text-lg font-semibold text-slate-100">
                      {vehicleDisplayName(vehicle)}
                    </h2>
                    <p class="text-xs text-slate-400">
                      {vehicleModelLabel(vehicle)} · Rental #{vehicle.id}
                      {#if vehicle.company_name}
                        · {vehicle.company_name}
                      {:else if vehicle.owner_name}
                        · Hosted by {vehicle.owner_name}
                      {/if}
                    </p>
                  </div>
                  {#if vehicle.cost !== null && vehicle.cost !== undefined}
                    <span class="font-mono text-xs text-slate-300 tabular-nums">
                      {formatCurrency(vehicle.cost)}
                    </span>
                  {/if}
                </div>

                <VehicleBadges {vehicle} />

                <p class="text-xs text-slate-400">
                  {vehicle.parts_count ?? 0} installed part(s)
                  {#if vehicle.has_decal}
                    · Custom livery included
                  {/if}
                </p>
              </div>

              <div
                class="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3"
              >
                {#if activeTab === 'own'}
                  <div class="flex items-center gap-2">
                    <a
                      href={`/vehicles/${vehicle.id}`}
                      class="rounded-md border border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
                    >
                      Inspect
                    </a>
                    <button
                      type="button"
                      data-testid={`rental-unlist-${vehicle.id}`}
                      disabled={busyId !== null}
                      onclick={() => promptUnlist(vehicle)}
                      class="rounded-md border border-amber-700/70 bg-amber-950/50 px-2.5 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-900/50 disabled:opacity-50"
                    >
                      Unlist
                    </button>
                  </div>
                {:else}
                  <span class="text-xs text-slate-500">Spawn near your character</span>
                {/if}

                <form method="post" action="?/rent" use:enhance={onActionSubmit}>
                  <input type="hidden" name="vehicle_id" value={vehicle.id} />
                  <button
                    type="submit"
                    data-testid={`rental-spawn-${vehicle.id}`}
                    disabled={busyId !== null || isOnline !== true}
                    title={isOnline !== true
                      ? 'Your character must be online in game to spawn a rental'
                      : 'Spawn rental vehicle in game'}
                    class="rounded-md bg-sky-500 px-3 py-1.5 text-xs font-semibold text-sky-950 hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {busyId === vehicle.id ? 'Spawning…' : 'Spawn Rental'}
                  </button>
                </form>
              </div>
            </div>
          </Card>
        {/each}
      </div>
    {/if}
  {/if}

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
    bind:open={unlistOpen}
    title={unlistTarget ? `Unlist ${vehicleDisplayName(unlistTarget)}?` : 'Unlist rental?'}
    description="This removes the vehicle from the community rental market and despawns any active rental copy."
    confirmLabel="Unlist Rental"
    tone="danger"
    busy={busyId !== null}
    onConfirm={() => unlistFormEl?.requestSubmit()}
  />
</section>
