<script lang="ts">
  import type { VehiclePartsResponse } from '$lib/api/types/vehicles';
  import Card from '$lib/components/ui/Card.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import Table from '$lib/components/ui/Table.svelte';
  import { formatDamagePercent, formatMassKg, formatPowerSummary } from './vehicleFormat';

  let { partsData }: { partsData: VehiclePartsResponse } = $props();

  const customCount = $derived(partsData.custom_parts?.length ?? 0);
  const incompatCount = $derived(partsData.incompatible_parts?.length ?? 0);
</script>

<div class="space-y-6">
  <div class="grid gap-4 sm:grid-cols-2">
    <Card testid="vehicle-power-card" title="Power & Drivetrain">
      <div class="mt-3 space-y-2 text-sm">
        <div class="flex items-center justify-between gap-2">
          <span class="text-slate-400">Peak Power</span>
          <span class="font-semibold text-slate-100 tabular-nums">
            {formatPowerSummary(partsData.power)}
          </span>
        </div>
        {#if partsData.power?.peak_torque_nm !== null && partsData.power?.peak_torque_nm !== undefined}
          <div class="flex items-center justify-between gap-2">
            <span class="text-slate-400">Peak Torque</span>
            <span class="font-medium text-slate-200 tabular-nums">
              {partsData.power.peak_torque_nm.toFixed(1)} Nm
              {#if partsData.power.peak_torque_rpm}
                @ {partsData.power.peak_torque_rpm.toLocaleString('en-US')} rpm
              {/if}
            </span>
          </div>
        {/if}
        <div class="flex items-center justify-between gap-2">
          <span class="text-slate-400">Engine</span>
          <span class="font-mono text-xs text-slate-200">
            {partsData.power?.engine_key ?? 'Unknown'}
          </span>
        </div>
        <div class="flex items-center justify-between gap-2">
          <span class="text-slate-400">Intake / Turbo</span>
          <span class="font-mono text-xs text-slate-300">
            {partsData.power?.intake_key ?? 'Stock'} · {partsData.power?.turbo_key ?? 'NA'}
          </span>
        </div>
      </div>
    </Card>

    <Card testid="vehicle-weight-card" title="Weight & Power-to-Weight">
      <div class="mt-3 space-y-2 text-sm">
        <div class="flex items-center justify-between gap-2">
          <span class="text-slate-400">Computed Total</span>
          <span class="font-semibold text-slate-100 tabular-nums">
            {formatMassKg(partsData.weight?.total_kg)}
          </span>
        </div>
        <div class="flex items-center justify-between gap-2">
          <span class="text-slate-400">Chassis / Parts</span>
          <span class="text-slate-200 tabular-nums">
            {formatMassKg(partsData.weight?.chassis_kg)} + {formatMassKg(
              partsData.weight?.parts_kg ?? 0,
            )}
          </span>
        </div>
        <div class="flex items-center justify-between gap-2">
          <span class="text-slate-400">Power-to-Weight</span>
          <span class="font-semibold text-sky-300 tabular-nums">
            {partsData.weight?.pwr_hp_per_t
              ? `${partsData.weight.pwr_hp_per_t.toFixed(1)} hp/t`
              : 'Unknown'}
          </span>
        </div>
        {#if (partsData.weight?.uncounted ?? 0) > 0}
          <p class="text-xs text-amber-300">
            {partsData.weight?.uncounted} installed part(s) have unmapped mass in gamedata.
          </p>
        {/if}
      </div>
    </Card>
  </div>

  {#if partsData.modded || incompatCount > 0}
    <div
      role="status"
      data-testid="vehicle-mod-alert"
      class="rounded-xl border border-amber-800/70 bg-amber-950/30 p-4 text-sm text-amber-200"
    >
      <div class="flex flex-wrap items-center gap-2 font-semibold">
        {#if partsData.modded}
          <StatusBadge
            tone="warn"
            label={`${customCount} Custom / Modded Part${customCount === 1 ? '' : 's'}`}
          />
        {/if}
        {#if incompatCount > 0}
          <StatusBadge
            tone="danger"
            label={`${incompatCount} Incompatible Part${incompatCount === 1 ? '' : 's'}`}
          />
        {/if}
      </div>
      <p class="mt-2 text-xs text-amber-300/90">
        Non-stock or incompatible parts are flagged below. Check event rules before entering
        official races.
      </p>
    </div>
  {:else if partsData.parts.length > 0}
    <div
      data-testid="vehicle-stock-badge"
      class="flex items-center gap-2 rounded-xl border border-emerald-900/60 bg-emerald-950/20 px-4 py-3 text-xs text-emerald-200"
    >
      <StatusBadge tone="ok" label="All Stock Parts" />
      <span>No custom or incompatible parts detected on this configuration.</span>
    </div>
  {/if}

  <Card testid="vehicle-parts-table-card" title={`Installed Parts (${partsData.parts.length})`}>
    <div class="mt-4">
      {#if partsData.parts.length === 0}
        <EmptyState
          testid="vehicle-parts-empty"
          message="No installed part records saved for this vehicle yet. Drive it in game to sync parts."
        />
      {:else}
        <Table caption="Installed vehicle parts" testid="vehicle-parts-table">
          <thead>
            <tr>
              <th>Slot</th>
              <th>Part</th>
              <th>Key</th>
              <th>Mass</th>
              <th>Damage</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {#each partsData.parts as part, idx (`${part.slot ?? idx}-${part.key ?? idx}`)}
              <tr>
                <td class="font-medium text-slate-300"
                  >{part.slot_name ?? `Slot ${part.slot ?? 0}`}</td
                >
                <td class="text-slate-100">
                  {part.display_name || part.key || '—'}
                  {#if part.final_drive_ratio}
                    <span class="ml-1.5 text-xs text-sky-300 tabular-nums">
                      ({part.final_drive_ratio}:1)
                    </span>
                  {/if}
                </td>
                <td class="font-mono text-xs text-slate-400">{part.key ?? '—'}</td>
                <td class="text-slate-300 tabular-nums">
                  {part.mass_kg !== null && part.mass_kg !== undefined
                    ? formatMassKg(part.mass_kg)
                    : '—'}
                </td>
                <td class="text-slate-300 tabular-nums">{formatDamagePercent(part.damage)}</td>
                <td>
                  <div class="flex flex-wrap gap-1">
                    {#if part.mod_label}
                      <StatusBadge tone="warn" label={part.mod_label} />
                    {:else if part.is_custom}
                      <StatusBadge tone="warn" label="Custom" />
                    {/if}
                    {#if part.is_incompatible}
                      <StatusBadge
                        tone="danger"
                        label={part.incompatible_reason
                          ? `Incompatible (${part.incompatible_reason})`
                          : 'Incompatible'}
                      />
                    {/if}
                    {#if !part.is_custom && !part.is_incompatible}
                      <StatusBadge tone="ok" label="Stock" />
                    {/if}
                  </div>
                </td>
              </tr>
            {/each}
          </tbody>
        </Table>
      {/if}
    </div>
  </Card>
</div>
