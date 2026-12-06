<script lang="ts">
  import type { VehicleSummary } from '$lib/api/types/vehicles';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';

  let { vehicle }: { vehicle: VehicleSummary } = $props();
</script>

<div class="flex flex-wrap items-center gap-1.5">
  {#if vehicle.is_company}
    <StatusBadge
      tone="info"
      label={vehicle.company_name ? `Company · ${vehicle.company_name}` : 'Company'}
    />
  {:else}
    <StatusBadge tone="neutral" label="Personal" />
  {/if}

  {#if vehicle.rental}
    <StatusBadge tone="ok" label="Rental" />
  {/if}

  {#if vehicle.has_decal}
    <StatusBadge tone="neutral" label="Livery" />
  {/if}

  {#if vehicle.for_sale}
    <StatusBadge tone="warn" label="For Sale" />
  {/if}
</div>
