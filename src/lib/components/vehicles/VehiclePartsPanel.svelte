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
      <div class="divide-rule mt-3 divide-y text-sm">
        <div class="flex items-center justify-between gap-2 py-2">
          <span class="text-fg-muted">Peak power</span>
          <span class="text-fg font-mono font-semibold tabular-nums">
            {formatPowerSummary(partsData.power)}
          </span>
        </div>
        {#if partsData.power?.peak_torque_nm !== null && partsData.power?.peak_torque_nm !== undefined}
          <div class="flex items-center justify-between gap-2 py-2">
            <span class="text-fg-muted">Peak torque</span>
            <span class="text-fg-secondary font-mono font-medium tabular-nums">
              {partsData.power.peak_torque_nm.toFixed(1)} Nm
              {#if partsData.power.peak_torque_rpm}
                @ {partsData.power.peak_torque_rpm.toLocaleString('en-US')} rpm
              {/if}
            </span>
          </div>
        {/if}
        <div class="flex items-center justify-between gap-2 py-2">
          <span class="text-fg-muted">Engine</span>
          <span class="text-fg-secondary font-mono text-xs">
            {partsData.power?.engine_key ?? 'Unknown'}
          </span>
        </div>
        <div class="flex items-center justify-between gap-2 py-2">
          <span class="text-fg-muted">Intake / Turbo</span>
          <span class="text-fg-secondary font-mono text-xs">
            {partsData.power?.intake_key ?? 'Stock'} · {partsData.power?.turbo_key ?? 'NA'}
          </span>
        </div>
      </div>
    </Card>

    <Card testid="vehicle-weight-card" title="Weight & Power-to-Weight">
      <div class="divide-rule mt-3 divide-y text-sm">
        <div class="flex items-center justify-between gap-2 py-2">
          <span class="text-fg-muted">Computed total</span>
          <span class="text-fg font-mono font-semibold tabular-nums">
            {formatMassKg(partsData.weight?.total_kg)}
          </span>
        </div>
        <div class="flex items-center justify-between gap-2 py-2">
          <span class="text-fg-muted">Chassis / Parts</span>
          <span class="text-fg-secondary font-mono tabular-nums">
            {formatMassKg(partsData.weight?.chassis_kg)} + {formatMassKg(
              partsData.weight?.parts_kg ?? 0,
            )}
          </span>
        </div>
        <div class="flex items-center justify-between gap-2 py-2">
          <span class="text-fg-muted">Power-to-weight</span>
          <span class="text-accent font-mono font-semibold tabular-nums">
            {partsData.weight?.pwr_hp_per_t
              ? `${partsData.weight.pwr_hp_per_t.toFixed(1)} hp/t`
              : 'Unknown'}
          </span>
        </div>
        {#if (partsData.weight?.uncounted ?? 0) > 0}
          <p class="text-warn pt-2 text-xs">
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
      class="border-warn bg-warn-soft text-fg border-l-3 p-4 text-sm"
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
      <p class="text-fg-secondary mt-2 text-xs">
        Non-stock or incompatible parts are flagged below. Check event rules before entering
        official races.
      </p>
    </div>
  {:else if partsData.parts.length > 0}
    <div
      data-testid="vehicle-stock-badge"
      class="border-ok bg-ok-soft text-fg flex items-center gap-2 border-l-3 px-4 py-3 text-xs"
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
                <td class="text-fg-secondary font-medium"
                  >{part.slot_name ?? `Slot ${part.slot ?? 0}`}</td
                >
                <td class="text-fg">
                  {part.display_name || part.key || '—'}
                  {#if part.final_drive_ratio}
                    <span class="text-accent ml-1.5 font-mono text-xs tabular-nums">
                      ({part.final_drive_ratio}:1)
                    </span>
                  {/if}
                </td>
                <td class="text-fg-muted font-mono text-xs">{part.key ?? '—'}</td>
                <td class="text-fg-secondary font-mono tabular-nums">
                  {part.mass_kg !== null && part.mass_kg !== undefined
                    ? formatMassKg(part.mass_kg)
                    : '—'}
                </td>
                <td class="text-fg-secondary font-mono tabular-nums"
                  >{formatDamagePercent(part.damage)}</td
                >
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
