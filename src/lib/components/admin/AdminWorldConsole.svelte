<script lang="ts">
  import { enhance } from '$app/forms';
  import type { SubmitFunction } from '@sveltejs/kit';
  import type { AdminWorldKind, AdminWorldResponse } from '$lib/api/types/admin';
  import type { DashboardResult } from '$lib/server/api';
  import { adminErrorMessage } from '$lib/components/admin/adminServer';
  import FetchError from '$lib/components/FetchError.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import ConfirmModal from '$lib/components/ui/ConfirmModal.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import Table from '$lib/components/ui/Table.svelte';
  import Tabs from '$lib/components/ui/Tabs.svelte';

  export interface WorldActionResult {
    action?: string;
    ok?: boolean;
    error?: string;
    message?: string;
  }

  let {
    world,
    actionResult = null,
  }: {
    world: DashboardResult<AdminWorldResponse>;
    actionResult?: WorldActionResult | null;
  } = $props();

  let activeTab = $state<
    'teleport_points' | 'garages' | 'dealerships' | 'fuel_pumps' | 'delivery_points'
  >('teleport_points');
  let spawnKind = $state<AdminWorldKind>('teleport_point');
  let spawnName = $state('');
  let spawnVehicleKey = $state('');
  let spawnX = $state('0');
  let spawnY = $state('0');
  let spawnZ = $state('0');
  let spawnYaw = $state('0');
  let spawnNotes = $state('');
  let busy = $state(false);

  let confirmSpawnOpen = $state(false);
  let spawnFormEl: HTMLFormElement | undefined = $state();

  let confirmRemoveOpen = $state(false);
  let removeTarget = $state<{ kind: AdminWorldKind; id: number; label: string } | null>(null);
  let removeFormEl: HTMLFormElement | undefined = $state();

  const ASSET_TABS = [
    { id: 'teleport_points', label: 'Teleport Points' },
    { id: 'garages', label: 'Garages' },
    { id: 'dealerships', label: 'Dealerships' },
    { id: 'fuel_pumps', label: 'Fuel Pumps' },
    { id: 'delivery_points', label: 'Delivery Points' },
  ] as const;

  const handleWorldEnhance: SubmitFunction = () => {
    busy = true;
    return async ({ update }) => {
      try {
        await update();
      } finally {
        busy = false;
      }
    };
  };

  function askRemove(kind: AdminWorldKind, id: number, label: string): void {
    removeTarget = { kind, id, label };
    confirmRemoveOpen = true;
  }

  function submitSpawn(): void {
    confirmSpawnOpen = false;
    spawnFormEl?.requestSubmit();
  }

  function submitRemove(): void {
    confirmRemoveOpen = false;
    removeFormEl?.requestSubmit();
  }
</script>

<div class="space-y-6">
  {#if actionResult?.error}
    <div role="alert" data-testid="admin-world-error" class="state-error">
      {adminErrorMessage(actionResult.error)}
    </div>
  {:else if actionResult?.ok && actionResult.message}
    <div
      role="status"
      data-testid="admin-world-success"
      class="rounded-md border border-emerald-900 bg-emerald-950/40 px-4 py-2.5 text-sm text-emerald-200"
    >
      {actionResult.message}
    </div>
  {/if}

  <Card title="Spawn Allow-Listed World Asset" testid="admin-world-spawn-card">
    <form
      bind:this={spawnFormEl}
      method="post"
      action="?/spawn"
      use:enhance={handleWorldEnhance}
      class="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
    >
      <label class="block text-xs text-slate-400">
        Asset Kind
        <select
          name="kind"
          bind:value={spawnKind}
          class="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100"
        >
          <option value="teleport_point">Teleport Point</option>
          <option value="garage">Garage</option>
          <option value="fuel_pump">Fuel Pump</option>
          <option value="dealership">Dealership</option>
        </select>
      </label>

      {#if spawnKind === 'teleport_point'}
        <label class="block text-xs text-slate-400">
          Point Name (max 20 chars)
          <input
            type="text"
            name="name"
            maxlength="20"
            bind:value={spawnName}
            class="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100"
          />
        </label>
      {:else if spawnKind === 'dealership'}
        <label class="block text-xs text-slate-400">
          Vehicle Key
          <input
            type="text"
            name="vehicle_key"
            placeholder="e.g. Tuscan"
            bind:value={spawnVehicleKey}
            class="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100"
          />
        </label>
      {:else}
        <label class="block text-xs text-slate-400">
          Notes
          <input
            type="text"
            name="notes"
            maxlength="200"
            bind:value={spawnNotes}
            class="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100"
          />
        </label>
      {/if}

      <label class="block text-xs text-slate-400">
        X
        <input
          type="number"
          step="any"
          name="x"
          bind:value={spawnX}
          class="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100"
        />
      </label>

      <label class="block text-xs text-slate-400">
        Y
        <input
          type="number"
          step="any"
          name="y"
          bind:value={spawnY}
          class="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100"
        />
      </label>

      <label class="block text-xs text-slate-400">
        Z
        <input
          type="number"
          step="any"
          name="z"
          bind:value={spawnZ}
          class="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100"
        />
      </label>

      <label class="block text-xs text-slate-400">
        Yaw
        <input
          type="number"
          step="any"
          name="yaw"
          bind:value={spawnYaw}
          class="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100"
        />
      </label>

      <div class="flex items-end sm:col-span-2">
        <button
          type="button"
          disabled={busy}
          data-testid="admin-world-spawn-btn"
          onclick={() => (confirmSpawnOpen = true)}
          class="rounded-md bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-50"
        >
          Spawn Asset
        </button>
      </div>
    </form>
  </Card>

  {#if world.state === 'ok'}
    {@const assets = world.data.assets}
    <Tabs tabs={ASSET_TABS} bind:activeTab label="World asset categories" />

    <Card testid="admin-world-list-card">
      {#if activeTab === 'teleport_points'}
        {#if assets.teleport_points.length === 0}
          <EmptyState
            testid="admin-world-tp-empty"
            message="No public teleport points configured."
          />
        {:else}
          <Table caption="Public teleport points" testid="admin-world-tp-table">
            <thead>
              <tr>
                <th scope="col">ID</th>
                <th scope="col">Name</th>
                <th scope="col">Coordinates</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {#each assets.teleport_points as tp (tp.id)}
                <tr data-testid="admin-world-tp-row">
                  <td class="font-mono text-xs text-slate-400">{tp.id}</td>
                  <td class="font-medium text-slate-100">{tp.name}</td>
                  <td class="font-mono text-xs text-slate-300">
                    {tp.x.toFixed(1)}, {tp.y.toFixed(1)}, {tp.z.toFixed(1)}
                  </td>
                  <td>
                    <button
                      type="button"
                      disabled={busy}
                      data-testid={`remove-tp-${tp.id}`}
                      onclick={() => askRemove('teleport_point', tp.id, tp.name)}
                      class="rounded border border-rose-800 px-2.5 py-1 text-xs font-medium text-rose-300 hover:bg-rose-950/60"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              {/each}
            </tbody>
          </Table>
        {/if}
      {:else if activeTab === 'garages'}
        {#if assets.garages.length === 0}
          <EmptyState testid="admin-world-garages-empty" message="No persisted garages found." />
        {:else}
          <Table caption="Persisted garages" testid="admin-world-garages-table">
            <thead>
              <tr>
                <th scope="col">ID</th>
                <th scope="col">Notes / Tag</th>
                <th scope="col">Host</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {#each assets.garages as g (g.id)}
                <tr>
                  <td class="font-mono text-xs text-slate-400">{g.id}</td>
                  <td class="text-sm text-slate-100">{g.notes || g.tag || 'Garage'}</td>
                  <td class="font-mono text-xs text-slate-400">{g.hostname}</td>
                  <td>
                    <button
                      type="button"
                      disabled={busy}
                      onclick={() => askRemove('garage', g.id, g.notes || `Garage #${g.id}`)}
                      class="rounded border border-rose-800 px-2.5 py-1 text-xs font-medium text-rose-300 hover:bg-rose-950/60"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              {/each}
            </tbody>
          </Table>
        {/if}
      {:else if activeTab === 'dealerships'}
        {#if assets.dealerships.length === 0}
          <EmptyState testid="admin-world-dealers-empty" message="No vehicle dealerships found." />
        {:else}
          <Table caption="Vehicle dealerships" testid="admin-world-dealers-table">
            <thead>
              <tr>
                <th scope="col">ID</th>
                <th scope="col">Vehicle</th>
                <th scope="col">Coordinates</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {#each assets.dealerships as d (d.id)}
                <tr>
                  <td class="font-mono text-xs text-slate-400">{d.id}</td>
                  <td class="font-medium text-slate-100">{d.vehicle_key ?? 'Unknown'}</td>
                  <td class="font-mono text-xs text-slate-300">
                    {d.x.toFixed(1)}, {d.y.toFixed(1)}, {d.z.toFixed(1)}
                  </td>
                  <td>
                    <button
                      type="button"
                      disabled={busy}
                      onclick={() =>
                        askRemove('dealership', d.id, d.vehicle_key ?? `Dealership #${d.id}`)}
                      class="rounded border border-rose-800 px-2.5 py-1 text-xs font-medium text-rose-300 hover:bg-rose-950/60"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              {/each}
            </tbody>
          </Table>
        {/if}
      {:else if activeTab === 'fuel_pumps'}
        {#if assets.fuel_pumps.length === 0}
          <EmptyState testid="admin-world-pumps-empty" message="No custom fuel pumps found." />
        {:else}
          <Table caption="Custom fuel pumps" testid="admin-world-pumps-table">
            <thead>
              <tr>
                <th scope="col">ID</th>
                <th scope="col">Notes / Tag</th>
                <th scope="col">Coordinates</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {#each assets.fuel_pumps as p (p.id)}
                <tr>
                  <td class="font-mono text-xs text-slate-400">{p.id}</td>
                  <td class="text-sm text-slate-100">{p.notes || p.tag || 'Fuel Pump'}</td>
                  <td class="font-mono text-xs text-slate-300">
                    {p.x.toFixed(1)}, {p.y.toFixed(1)}, {p.z.toFixed(1)}
                  </td>
                  <td>
                    <button
                      type="button"
                      disabled={busy}
                      onclick={() => askRemove('fuel_pump', p.id, p.notes || `Fuel Pump #${p.id}`)}
                      class="rounded border border-rose-800 px-2.5 py-1 text-xs font-medium text-rose-300 hover:bg-rose-950/60"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              {/each}
            </tbody>
          </Table>
        {/if}
      {:else}
        {#if assets.delivery_points.length === 0}
          <EmptyState testid="admin-world-dp-empty" message="No delivery points loaded." />
        {:else}
          <Table caption="World delivery points" testid="admin-world-dp-table">
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Type</th>
                <th scope="col">Trade Role</th>
                <th scope="col">GUID</th>
              </tr>
            </thead>
            <tbody>
              {#each assets.delivery_points as dp (dp.guid)}
                <tr>
                  <td class="font-medium text-slate-100">{dp.name}</td>
                  <td class="text-xs text-slate-300">{dp.type || '—'}</td>
                  <td><StatusBadge tone="neutral" label={dp.trade_role} /></td>
                  <td class="font-mono text-xs text-slate-400">{dp.guid}</td>
                </tr>
              {/each}
            </tbody>
          </Table>
        {/if}
      {/if}
    </Card>
  {:else}
    <FetchError
      state={world.state === 'error' ? 'error' : world.state}
      resource="world assets"
      status={world.state === 'error' ? world.status : undefined}
    />
  {/if}
</div>

<form
  bind:this={removeFormEl}
  method="post"
  action="?/remove"
  use:enhance={handleWorldEnhance}
  class="hidden"
>
  <input type="hidden" name="kind" value={removeTarget?.kind ?? ''} />
  <input type="hidden" name="asset_id" value={removeTarget?.id ?? 0} />
</form>

<ConfirmModal
  bind:open={confirmSpawnOpen}
  title="Spawn world asset?"
  description={`Create and spawn allow-listed ${spawnKind} at (${spawnX}, ${spawnY}, ${spawnZ}).`}
  confirmLabel="Spawn Asset"
  tone="primary"
  {busy}
  onConfirm={submitSpawn}
/>

{#if removeTarget}
  <ConfirmModal
    bind:open={confirmRemoveOpen}
    title="Remove world asset?"
    description={`Permanently remove ${removeTarget.kind} "${removeTarget.label}" (#${removeTarget.id}).`}
    confirmLabel="Remove"
    confirmPhrase="REMOVE"
    tone="danger"
    {busy}
    onConfirm={submitRemove}
  />
{/if}
