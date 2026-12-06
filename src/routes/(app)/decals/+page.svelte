<script lang="ts">
  import { enhance } from '$app/forms';
  import type { SubmitFunction } from '@sveltejs/kit';
  import type { DecalSummary } from '$lib/api/types/vehicles';
  import FetchError from '$lib/components/FetchError.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import ConfirmModal from '$lib/components/ui/ConfirmModal.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import {
    filterDecals,
    formatCurrency,
    vehicleErrorMessage,
  } from '$lib/components/vehicles/vehicleFormat';
  import type { ActionData, PageData } from './$types';

  let { data, form = null }: { data: PageData; form?: ActionData | null } = $props();

  let searchQuery = $state('');
  let busyId = $state<number | null>(null);
  let deleteTarget = $state<DecalSummary | null>(null);
  let deleteOpen = $state(false);
  let deleteFormEl: HTMLFormElement | undefined = $state();
  let copiedId = $state<number | null>(null);

  const allDecals = $derived(data.decals.state === 'ok' ? data.decals.data.items : []);
  const filteredDecals = $derived(filterDecals(allDecals, searchQuery));

  const SAFE_HEX_COLOR = /^#[0-9a-fA-F]{3,8}$/;
  function safeHexColor(hex: string): string {
    const trimmed = hex.trim();
    return SAFE_HEX_COLOR.test(trimmed) ? trimmed : '#334155';
  }

  const onDeleteSubmit: SubmitFunction = () => {
    busyId = deleteTarget?.id ?? null;
    return async ({ update }) => {
      try {
        await update();
      } finally {
        busyId = null;
        deleteOpen = false;
        deleteTarget = null;
      }
    };
  };

  function promptDelete(decal: DecalSummary): void {
    deleteTarget = decal;
    deleteOpen = true;
  }

  async function copyApplyCommand(decal: DecalSummary): Promise<void> {
    const code = decal.hash ? decal.hash : decal.name;
    try {
      await navigator.clipboard.writeText(`/apply_decal ${code}`);
      copiedId = decal.id;
      setTimeout(() => {
        if (copiedId === decal.id) copiedId = null;
      }, 2000);
    } catch {
      // Clipboard unavailable in non-HTTPS contexts
    }
  }
</script>

<svelte:head><title>Saved Decals · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-5xl space-y-6">
  <div class="flex flex-wrap items-start justify-between gap-4">
    <PageHeader
      title="Saved Decals & Liveries"
      description="Liveries saved via /save_decal in game. Apply with /apply_decal or clean up old designs."
    />
    <a
      href="/vehicles"
      class="rounded-md border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-700"
    >
      ← Garage
    </a>
  </div>

  {#if form?.error}
    <p role="alert" data-testid="decals-action-error" class="state-error">
      {vehicleErrorMessage(form.error)}
    </p>
  {:else if form?.success}
    <p
      role="status"
      data-testid="decals-action-success"
      class="rounded-md border border-emerald-900 bg-emerald-950/40 px-4 py-2.5 text-sm text-emerald-200"
    >
      Deleted decal #{form.decalId}.
    </p>
  {/if}

  {#if data.decals.state !== 'ok'}
    <FetchError
      state={data.decals.state === 'error' ? 'error' : data.decals.state}
      resource="decals"
      status={data.decals.state === 'error' ? data.decals.status : undefined}
    />
  {:else}
    <div class="flex flex-wrap items-center justify-between gap-3">
      <p class="text-xs text-slate-400 tabular-nums">
        {allDecals.length} saved decal{allDecals.length === 1 ? '' : 's'}
      </p>

      <label class="w-full sm:w-64">
        <span class="sr-only">Search decals</span>
        <input
          type="search"
          bind:value={searchQuery}
          placeholder="Search name, hash, vehicle..."
          data-testid="decals-search"
          class="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100 placeholder:text-slate-500"
        />
      </label>
    </div>

    {#if allDecals.length === 0}
      <EmptyState
        testid="decals-empty"
        message="No saved decals yet. Sit in a vehicle in game and run /save_decal [name]."
      />
    {:else if filteredDecals.length === 0}
      <EmptyState testid="decals-filter-empty" message="No saved decals match your search." />
    {:else}
      <div class="grid gap-4 md:grid-cols-2" data-testid="decals-list">
        {#each filteredDecals as decal (decal.id)}
          <Card testid={`decal-card-${decal.id}`}>
            <div class="flex h-full flex-col justify-between gap-4">
              <div class="space-y-2.5">
                <div class="flex items-start justify-between gap-3">
                  <div>
                    <h2 class="text-lg font-semibold text-slate-100">{decal.name}</h2>
                    <p class="text-xs text-slate-400">
                      {decal.vehicle_label ?? decal.vehicle_key ?? 'Any vehicle'}
                      {#if decal.layers_count !== undefined}
                        · {decal.layers_count} layer{decal.layers_count === 1 ? '' : 's'}
                      {/if}
                    </p>
                  </div>

                  {#if decal.hash}
                    <span class="rounded bg-slate-950 px-2 py-0.5 font-mono text-xs text-slate-400">
                      #{decal.hash.slice(0, 8)}
                    </span>
                  {/if}
                </div>

                <div class="flex flex-wrap items-center gap-1.5">
                  <StatusBadge
                    tone={decal.private === false ? 'info' : 'neutral'}
                    label={decal.private === false ? 'Public' : 'Private'}
                  />
                  {#if decal.can_apply}
                    <StatusBadge tone="ok" label="Ready to Apply" />
                  {:else}
                    <StatusBadge tone="warn" label="No Config" />
                  {/if}
                  {#if (decal.price ?? 0) > 0}
                    <StatusBadge tone="neutral" label={formatCurrency(decal.price)} />
                  {/if}
                </div>

                {#if decal.preview_colors && decal.preview_colors.length > 0}
                  <div class="flex items-center gap-2 pt-1 text-xs text-slate-400">
                    <span>Palette:</span>
                    <div class="flex items-center gap-1.5">
                      {#each decal.preview_colors as hex, idx (`${hex}-${idx}`)}
                        <span
                          aria-label={`Color ${hex}`}
                          title={hex}
                          class="inline-block h-4 w-4 rounded-full border border-slate-600"
                          style:background-color={safeHexColor(hex)}
                        ></span>
                      {/each}
                    </div>
                  </div>
                {/if}
              </div>

              <div
                class="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3"
              >
                <button
                  type="button"
                  data-testid={`decal-copy-${decal.id}`}
                  onclick={() => void copyApplyCommand(decal)}
                  class="rounded-md border border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
                >
                  {copiedId === decal.id ? 'Copied /apply_decal!' : 'Copy /apply_decal'}
                </button>

                <button
                  type="button"
                  data-testid={`decal-delete-${decal.id}`}
                  disabled={busyId !== null}
                  onclick={() => promptDelete(decal)}
                  class="rounded-md border border-rose-800/70 bg-rose-950/50 px-2.5 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-900/60 disabled:opacity-50"
                >
                  Delete
                </button>
              </div>
            </div>
          </Card>
        {/each}
      </div>
    {/if}
  {/if}

  <form
    bind:this={deleteFormEl}
    method="post"
    action="?/deleteDecal"
    class="hidden"
    use:enhance={onDeleteSubmit}
  >
    <input type="hidden" name="decal_id" value={deleteTarget?.id ?? ''} />
  </form>

  <ConfirmModal
    bind:open={deleteOpen}
    title={deleteTarget ? `Delete decal "${deleteTarget.name}"?` : 'Delete decal?'}
    description="This permanently removes the saved decal from your account. Existing vehicles painted with it are unaffected."
    confirmLabel="Delete Decal"
    tone="danger"
    busy={busyId !== null}
    onConfirm={() => deleteFormEl?.requestSubmit()}
  />
</section>
