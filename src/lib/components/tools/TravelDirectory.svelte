<script lang="ts">
  import { enhance } from '$app/forms';
  import type { SubmitFunction } from '@sveltejs/kit';
  import type { TravelPointsResponse } from '$lib/api/types/travel';
  import Card from '$lib/components/ui/Card.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import Table from '$lib/components/ui/Table.svelte';
  import { formatCoordinate, travelBlockExplanation, travelErrorMessage } from './toolsFormat';

  export interface TravelFormState {
    action?: 'teleport';
    success?: boolean;
    error?: string;
    point_name?: string;
    cooldown_remaining_seconds?: number;
  }

  let {
    travel,
    form = null,
  }: {
    travel: TravelPointsResponse;
    form?: TravelFormState | null;
  } = $props();

  let searchQuery = $state('');
  let teleportingPoint = $state<string | null>(null);

  const effectiveCooldown = $derived(
    form?.action === 'teleport' && typeof form.cooldown_remaining_seconds === 'number'
      ? Math.max(travel.cooldown_remaining_seconds, form.cooldown_remaining_seconds)
      : travel.cooldown_remaining_seconds,
  );

  const effectiveState = $derived<TravelPointsResponse>({
    ...travel,
    cooldown_remaining_seconds: effectiveCooldown,
    can_teleport: travel.can_teleport && effectiveCooldown === 0,
  });

  const blockExplanation = $derived(travelBlockExplanation(effectiveState));

  const filteredPoints = $derived.by(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return travel.points;
    return travel.points.filter((p) => p.name.toLowerCase().includes(q));
  });

  function makeTeleportSubmit(pointName: string): SubmitFunction {
    return () => {
      teleportingPoint = pointName;
      return async ({ update }) => {
        try {
          await update({ reset: false });
        } finally {
          teleportingPoint = null;
        }
      };
    };
  }
</script>

<div class="space-y-6" data-testid="travel-directory">
  <!-- Readiness Banner -->
  <Card label="Fast-travel readiness" testid="travel-readiness-card">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap items-center gap-2">
        <StatusBadge
          testid="travel-online-badge"
          tone={travel.online ? 'ok' : 'warn'}
          label={travel.online ? 'Online' : 'Offline'}
        />
        <StatusBadge
          testid="travel-rp-badge"
          tone={travel.rp_mode ? 'info' : 'neutral'}
          label={travel.rp_mode ? 'RP Mode: ON [R]' : 'RP Mode: OFF'}
        />
        {#if travel.teleport_locked}
          <StatusBadge testid="travel-locked-badge" tone="danger" label="Teleport Locked" />
        {/if}
        {#if effectiveCooldown > 0}
          <StatusBadge
            testid="travel-cooldown-badge"
            tone="warn"
            label={`Cooldown: ${effectiveCooldown}s`}
          />
        {/if}
      </div>

      <span class="text-xs text-slate-400">
        {travel.points.length} public destination{travel.points.length === 1 ? '' : 's'}
      </span>
    </div>

    {#if blockExplanation}
      <p role="status" data-testid="travel-block-explanation" class="state-warning mt-3">
        {blockExplanation}
      </p>
    {/if}

    {#if form?.action === 'teleport' && form.error}
      <p role="alert" data-testid="travel-error" class="state-error mt-3">
        {travelErrorMessage(form.error, form.cooldown_remaining_seconds)}
      </p>
    {:else if form?.action === 'teleport' && form.success}
      <p
        role="status"
        data-testid="travel-success"
        class="mt-3 rounded-md border border-emerald-900 bg-emerald-950/40 px-3 py-2 text-sm text-emerald-200"
      >
        Teleported to <span class="font-semibold">{form.point_name}</span>.
      </p>
    {/if}

    <p class="mt-3 text-xs text-slate-400">
      Public fast-travel moves your character on foot (cargo and trailers are reset).
    </p>
  </Card>

  <!-- Points Directory -->
  <Card title="Public Teleport Points" testid="travel-points-card">
    <div class="mt-3 flex flex-wrap items-center justify-between gap-3">
      <div class="w-full max-w-xs">
        <label for="travel-search" class="sr-only">Filter teleport points</label>
        <input
          id="travel-search"
          type="search"
          data-testid="travel-search-input"
          bind:value={searchQuery}
          placeholder="Search destinations..."
          class="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100 placeholder:text-slate-500"
        />
      </div>
      <span class="text-xs text-slate-400 tabular-nums">
        Showing {filteredPoints.length} of {travel.points.length}
      </span>
    </div>

    {#if filteredPoints.length === 0}
      <div class="mt-4">
        <EmptyState
          testid="travel-points-empty"
          message={travel.points.length === 0
            ? 'No public teleport points are configured.'
            : 'No teleport points match that filter.'}
        />
      </div>
    {:else}
      <div class="mt-4">
        <Table caption="Public teleport destinations" testid="travel-points-table">
          <thead>
            <tr>
              <th scope="col">Destination</th>
              <th scope="col">Coordinates (X, Y, Z)</th>
              <th scope="col">Distance</th>
              <th scope="col"><span class="sr-only">Teleport</span></th>
            </tr>
          </thead>
          <tbody>
            {#each filteredPoints as point (point.name)}
              {@const disabled =
                !effectiveState.can_teleport || point.restricted || teleportingPoint !== null}
              <tr data-testid={`travel-row-${point.name}`}>
                <td class="font-medium text-slate-100">
                  <div class="flex flex-wrap items-center gap-2">
                    <span>{point.name}</span>
                    {#if point.restricted}
                      <StatusBadge tone="danger" label="Restricted on duty" />
                    {/if}
                  </div>
                </td>
                <td class="font-mono text-xs text-slate-400 tabular-nums">
                  {formatCoordinate(point.x)}, {formatCoordinate(point.y)}, {formatCoordinate(
                    point.z,
                  )}
                </td>
                <td class="text-slate-300 tabular-nums">
                  {point.distance_km !== null ? `${point.distance_km.toFixed(1)} km` : '—'}
                </td>
                <td class="text-right">
                  <form
                    method="post"
                    action="?/teleport"
                    use:enhance={makeTeleportSubmit(point.name)}
                  >
                    <input type="hidden" name="point_name" value={point.name} />
                    <button
                      type="submit"
                      data-testid={`travel-teleport-btn-${point.name}`}
                      {disabled}
                      title={blockExplanation ??
                        (point.restricted
                          ? 'Restricted on police duty'
                          : `Teleport to ${point.name}`)}
                      class="rounded-md bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
                    >
                      {teleportingPoint === point.name ? 'Teleporting...' : 'Teleport'}
                    </button>
                  </form>
                </td>
              </tr>
            {/each}
          </tbody>
        </Table>
      </div>
    {/if}
  </Card>
</div>
