<script lang="ts">
  import { enhance } from '$app/forms';
  import type { SubmitFunction } from '@sveltejs/kit';
  import CharacterScope from '$lib/components/CharacterScope.svelte';
  import FetchError from '$lib/components/FetchError.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import ConfirmModal from '$lib/components/ui/ConfirmModal.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import VehicleBadges from '$lib/components/vehicles/VehicleBadges.svelte';
  import VehiclePartsPanel from '$lib/components/vehicles/VehiclePartsPanel.svelte';
  import {
    formatCurrency,
    formatLocation,
    vehicleDisplayName,
    vehicleErrorMessage,
    vehicleModelLabel,
  } from '$lib/components/vehicles/vehicleFormat';
  import type { ActionData, PageData } from './$types';

  let { data, form = null }: { data: PageData; form?: ActionData | null } = $props();

  const detail = $derived(data.detail?.state === 'ok' ? data.detail.data : null);
  const partsData = $derived(data.parts?.state === 'ok' ? data.parts.data : null);
  const isOnline = $derived(data.presence?.state === 'ok' ? data.presence.data.online : null);

  let aliasDraft = $state('');
  let lastSyncedDetailId = $state<number | null>(null);
  let busy = $state(false);
  let despawnOpen = $state(false);
  let despawnFormEl: HTMLFormElement | undefined = $state();
  let unlistOpen = $state(false);
  let unlistFormEl: HTMLFormElement | undefined = $state();

  $effect(() => {
    if (detail && lastSyncedDetailId !== detail.id) {
      aliasDraft = detail.alias ?? '';
      lastSyncedDetailId = detail.id;
    }
  });

  const onActionSubmit: SubmitFunction = () => {
    busy = true;
    return async ({ update }) => {
      try {
        await update();
      } finally {
        busy = false;
        despawnOpen = false;
        unlistOpen = false;
      }
    };
  };

  function swatchRgb(color: { R?: number; G?: number; B?: number } | undefined): string {
    if (!color) return '#334155';
    const r = Math.max(0, Math.min(255, Math.round(color.R ?? 0)));
    const g = Math.max(0, Math.min(255, Math.round(color.G ?? 0)));
    const b = Math.max(0, Math.min(255, Math.round(color.B ?? 0)));
    return `rgb(${r}, ${g}, ${b})`;
  }
</script>

<svelte:head>
  <title
    >{detail ? `${vehicleDisplayName(detail)} · ` : ''}Vehicle detail · AMC Player Dashboard</title
  >
</svelte:head>

<section class="mx-auto max-w-5xl space-y-6">
  <div class="flex flex-wrap items-center justify-between gap-2">
    <a href="/vehicles" class="text-sm text-sky-300 hover:underline">← Back to Garage</a>
    <CharacterScope
      characterGuid={data.selectedCharacter?.guid ?? null}
      characterName={data.selectedCharacter?.name ?? null}
    />
  </div>

  {#if data.invalidId || (data.detail?.state === 'error' && data.detail.status === 404)}
    <PageHeader title="Vehicle not found" description="This vehicle ID does not exist." />
    <EmptyState
      testid="vehicle-not-found"
      message="No matching vehicle was found in your garage."
    />
  {:else if data.detail && data.detail.state !== 'ok'}
    <PageHeader title="Vehicle detail" description="Specs, parts, and management." />
    <FetchError
      state={data.detail.state === 'error' ? 'error' : data.detail.state}
      resource="vehicle detail"
      status={data.detail.state === 'error' ? data.detail.status : undefined}
    />
  {:else if detail}
    {#if form?.error}
      <p role="alert" data-testid="vehicle-detail-error" class="state-error">
        {vehicleErrorMessage(form.error)}
      </p>
    {:else if form?.success}
      <p
        role="status"
        data-testid="vehicle-detail-success"
        class="rounded-md border border-emerald-900 bg-emerald-950/40 px-4 py-2.5 text-sm text-emerald-200"
      >
        {#if form.action === 'rename'}
          {form.alias ? `Alias updated to "${form.alias}".` : 'Vehicle alias cleared.'}
        {:else if form.action === 'toggleRental'}
          Vehicle {form.rental ? 'listed for rental' : 'removed from rentals'}.
        {:else if form.action === 'despawn'}
          Despawn command sent for {vehicleDisplayName(detail)}.
        {/if}
      </p>
    {/if}

    <Card testid="vehicle-detail-header">
      <div class="space-y-4">
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div class="space-y-2">
            <div class="flex flex-wrap items-center gap-2.5">
              <h1 class="text-2xl font-semibold text-slate-100">{vehicleDisplayName(detail)}</h1>
              <StatusBadge
                tone={isOnline === true ? 'ok' : 'warn'}
                label={isOnline === true
                  ? 'Online'
                  : isOnline === false
                    ? 'Offline'
                    : 'Presence unavailable'}
              />
            </div>
            <p class="text-xs text-slate-400">
              {vehicleModelLabel(detail)} · Reg #{detail.id}
              {#if detail.vehicle_id}
                · In-game ID #{detail.vehicle_id}
              {/if}
            </p>
            <VehicleBadges vehicle={detail} />
          </div>

          <div class="flex flex-wrap items-center gap-2">
            {#if detail.rental}
              <button
                type="button"
                data-testid="vehicle-detail-rental-toggle"
                disabled={busy}
                onclick={() => (unlistOpen = true)}
                class="rounded-md border border-amber-700 bg-amber-950/60 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-900/60 disabled:opacity-50"
              >
                Unlist Rental
              </button>
            {:else}
              <form method="post" action="?/toggleRental" use:enhance={onActionSubmit}>
                <input type="hidden" name="rental" value="true" />
                <button
                  type="submit"
                  data-testid="vehicle-detail-rental-toggle"
                  disabled={busy}
                  class="rounded-md border border-emerald-700 bg-emerald-950/60 px-3 py-1.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-900/60 disabled:opacity-50"
                >
                  List as Rental
                </button>
              </form>
            {/if}

            <button
              type="button"
              data-testid="vehicle-detail-despawn"
              disabled={busy || isOnline !== true}
              title={isOnline !== true
                ? 'Must be online in game to despawn a vehicle'
                : 'Despawn active vehicle in game'}
              onclick={() => (despawnOpen = true)}
              class="rounded-md border border-rose-700 bg-rose-950/60 px-3 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-900/60 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Despawn Vehicle
            </button>
          </div>
        </div>

        <dl class="grid gap-3 border-t border-slate-800 pt-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt class="text-slate-400">Catalog Price</dt>
            <dd class="mt-0.5 font-medium text-slate-200 tabular-nums">
              {formatCurrency(detail.cost)}
            </dd>
          </div>
          <div>
            <dt class="text-slate-400">Last Location</dt>
            <dd class="mt-0.5 font-mono text-slate-200 tabular-nums">
              {formatLocation(detail.location)}
            </dd>
          </div>
          <div>
            <dt class="text-slate-400">Decal Layers</dt>
            <dd class="mt-0.5 font-medium text-slate-200 tabular-nums">
              {detail.decal_layers_count ?? 0}
            </dd>
          </div>
          <div>
            <dt class="text-slate-400">Owner Profit Share</dt>
            <dd class="mt-0.5 font-medium text-slate-200 tabular-nums">
              {detail.profit_share !== null && detail.profit_share !== undefined
                ? `${detail.profit_share}%`
                : 'Default (0%)'}
            </dd>
          </div>
        </dl>

        {#if detail.body_colors && detail.body_colors.length > 0}
          <div class="flex flex-wrap items-center gap-2 border-t border-slate-800 pt-3 text-xs">
            <span class="text-slate-400">Paint Slots:</span>
            {#each detail.body_colors as slot, idx (slot.MaterialSlotName ?? idx)}
              <span
                class="inline-flex items-center gap-1.5 rounded-md border border-slate-800 bg-slate-950/70 px-2 py-1 text-slate-300"
              >
                <span
                  aria-hidden="true"
                  class="inline-block h-3 w-3 rounded-full border border-slate-600"
                  style:background-color={swatchRgb(slot.Color)}
                ></span>
                {slot.MaterialSlotName || `Slot ${idx + 1}`}
              </span>
            {/each}
          </div>
        {/if}

        <form
          method="post"
          action="?/rename"
          use:enhance={onActionSubmit}
          class="flex flex-wrap items-end gap-2 border-t border-slate-800 pt-4"
        >
          <label class="flex-1 sm:max-w-xs">
            <span class="block text-xs font-medium text-slate-400"
              >Vehicle Alias (max 32 chars)</span
            >
            <input
              type="text"
              name="alias"
              maxlength={32}
              bind:value={aliasDraft}
              placeholder="e.g. Jeju Touge Spec"
              data-testid="vehicle-alias-input"
              class="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100 placeholder:text-slate-500"
            />
          </label>
          <button
            type="submit"
            data-testid="vehicle-alias-save"
            disabled={busy}
            class="rounded-md bg-sky-500 px-3 py-1.5 text-xs font-semibold text-sky-950 hover:bg-sky-400 disabled:opacity-50"
          >
            {busy ? 'Saving…' : 'Save Alias'}
          </button>
        </form>
      </div>
    </Card>

    {#if partsData}
      <VehiclePartsPanel {partsData} />
    {:else if data.parts && data.parts.state !== 'ok'}
      <FetchError
        state={data.parts.state === 'error' ? 'error' : data.parts.state}
        resource="vehicle parts"
        status={data.parts.state === 'error' ? data.parts.status : undefined}
      />
    {/if}

    <form
      bind:this={despawnFormEl}
      method="post"
      action="?/despawn"
      class="hidden"
      use:enhance={onActionSubmit}
    ></form>

    <ConfirmModal
      bind:open={despawnOpen}
      title={`Despawn ${vehicleDisplayName(detail)}?`}
      description="This despawns your active vehicle in game (and clears any spawned rental copy if listed)."
      confirmLabel="Despawn Vehicle"
      tone="danger"
      {busy}
      onConfirm={() => despawnFormEl?.requestSubmit()}
    />

    <form
      bind:this={unlistFormEl}
      method="post"
      action="?/toggleRental"
      class="hidden"
      use:enhance={onActionSubmit}
    >
      <input type="hidden" name="rental" value="false" />
    </form>

    <ConfirmModal
      bind:open={unlistOpen}
      title={`Unlist ${vehicleDisplayName(detail)} from rentals?`}
      description="This removes the vehicle from community rentals and despawns any active rental copy."
      confirmLabel="Unlist Rental"
      tone="danger"
      {busy}
      onConfirm={() => unlistFormEl?.requestSubmit()}
    />
  {/if}
</section>
