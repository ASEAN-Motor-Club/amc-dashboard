<script lang="ts">
  import { enhance } from '$app/forms';
  import type { SubmitFunction } from '@sveltejs/kit';
  import { tick } from 'svelte';
  import type {
    PowerClass,
    PowerPartsResponse,
    PowerRecommendHit,
    PowerRecommendResponse,
    PowerSetupResponse,
    PowerVehicle,
    PowerVersionResponse,
  } from '$lib/api/types/power';
  import Card from '$lib/components/ui/Card.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import Table from '$lib/components/ui/Table.svelte';
  import { formatAmount } from '$lib/format';
  import { dynoCurveGeometry, powerErrorMessage } from './toolsFormat';

  export interface PowerFormState {
    action?: 'setup' | 'recommend';
    success?: boolean;
    error?: string;
    setup?: PowerSetupResponse;
    recommend?: PowerRecommendResponse;
  }

  let {
    vehicles,
    classes,
    parts,
    initialSetup = null,
    version = null,
    form = null,
  }: {
    vehicles: PowerVehicle[];
    classes: PowerClass[];
    parts: PowerPartsResponse;
    initialSetup?: PowerSetupResponse | null;
    version?: PowerVersionResponse | null;
    form?: PowerFormState | null;
  } = $props();

  let activeTab = $state<'setup' | 'recommend'>('setup');
  let vehicleSearch = $state('');
  let engineCategory = $state<string>('all');
  let showProvenance = $state(false);
  let submittingSetup = $state(false);
  let submittingRecommend = $state(false);
  let setupFormEl: HTMLFormElement | undefined = $state();

  // Overrides remain undefined until the user interacts so initial props are never captured stale.
  let selectedVehicleOverride = $state<string | undefined>(undefined);
  let selectedEngineOverride = $state<string | undefined>(undefined);
  let selectedIntakeOverride = $state<string | undefined>(undefined);
  let selectedTurboOverride = $state<string | undefined>(undefined);

  // Recommender inputs
  let targetMode = $state<'hp' | 'class'>('hp');
  let targetHp = $state<string>('300');
  let targetClass = $state<string>('');
  let branch = $state<string>('all');
  let recCategory = $state<string>('');
  let minMass = $state<string>('');
  let maxMass = $state<string>('');
  let sortBy = $state<string>('closeness');

  const activeSetup = $derived(form?.action === 'setup' && form.setup ? form.setup : initialSetup);
  const activeRecommend = $derived(
    form?.action === 'recommend' && form.recommend ? form.recommend : null,
  );

  const selectedVehicle = $derived(
    selectedVehicleOverride !== undefined
      ? selectedVehicleOverride
      : (activeSetup?.vehicle ?? parts.vehicle ?? ''),
  );

  const vehicleObj = $derived(vehicles.find((v) => v.id === selectedVehicle) ?? null);

  const selectedEngine = $derived(
    selectedEngineOverride !== undefined
      ? selectedEngineOverride
      : (activeSetup?.engine_part ?? parts.default_engine ?? parts.engines[0]?.id ?? ''),
  );

  const engineObj = $derived(parts.engines.find((e) => e.id === selectedEngine) ?? null);
  const isEvSelected = $derived(
    Boolean(
      engineObj?.fuel?.toLowerCase() === 'electric' ||
      (selectedEngineOverride === undefined && activeSetup?.is_ev) ||
      (vehicleObj?.fuel?.toLowerCase() === 'electric' &&
        selectedEngine === vehicleObj?.default_engine),
    ),
  );

  const selectedIntake = $derived(
    selectedIntakeOverride !== undefined
      ? selectedIntakeOverride
      : (activeSetup?.intake_part ?? ''),
  );

  const selectedTurbo = $derived(
    selectedTurboOverride !== undefined ? selectedTurboOverride : (activeSetup?.turbo_part ?? ''),
  );

  const filteredVehicles = $derived.by(() => {
    const q = vehicleSearch.trim().toLowerCase();
    if (!q) return vehicles;
    return vehicles.filter(
      (v) => v.name.toLowerCase().includes(q) || v.id.toLowerCase().includes(q),
    );
  });

  const filteredEngines = $derived.by(() => {
    if (engineCategory === 'all') return parts.engines;
    return parts.engines.filter((e) => e.category === engineCategory);
  });

  const powerCurve = $derived(
    activeSetup && activeSetup.curve_points.length > 0
      ? dynoCurveGeometry(activeSetup.curve_points, 'power_hp')
      : null,
  );
  const torqueCurve = $derived(
    activeSetup && activeSetup.curve_points.length > 0
      ? dynoCurveGeometry(activeSetup.curve_points, 'torque_nm')
      : null,
  );

  function handleVehicleChange(nextVehicle: string) {
    selectedVehicleOverride = nextVehicle;
    const matched = vehicles.find((v) => v.id === nextVehicle);
    if (matched) {
      selectedEngineOverride = matched.default_engine;
      if (matched.fuel.toLowerCase() === 'electric') {
        selectedIntakeOverride = '';
        selectedTurboOverride = '';
      }
    }
  }

  function handleEngineChange(nextEngine: string) {
    selectedEngineOverride = nextEngine;
    const matched = parts.engines.find((e) => e.id === nextEngine);
    if (matched?.fuel?.toLowerCase() === 'electric') {
      selectedIntakeOverride = '';
      selectedTurboOverride = '';
    }
  }

  async function loadBuildIntoDyno(hit: PowerRecommendHit) {
    selectedEngineOverride = hit.engine_part;
    selectedIntakeOverride = hit.intake_part ?? '';
    selectedTurboOverride = hit.turbo_part ?? '';
    activeTab = 'setup';
    await tick();
    setupFormEl?.requestSubmit();
  }

  const onSetupSubmit: SubmitFunction = () => {
    submittingSetup = true;
    return async ({ update }) => {
      try {
        await update({ reset: false });
      } finally {
        submittingSetup = false;
      }
    };
  };

  const onRecommendSubmit: SubmitFunction = () => {
    submittingRecommend = true;
    return async ({ update }) => {
      try {
        await update({ reset: false });
      } finally {
        submittingRecommend = false;
      }
    };
  };

  const modelVer = $derived(
    version?.model_version ??
      parts.provenance?.model_version ??
      activeSetup?.model_version ??
      '1.1.0',
  );
  const dataVer = $derived(
    version?.data_version ?? parts.provenance?.data_version ?? activeSetup?.data_version ?? '',
  );
</script>

<div class="space-y-6" data-testid="power-calculator">
  <!-- Provenance & Mode Bar -->
  <div class="flex flex-wrap items-center justify-between gap-3">
    <div role="tablist" aria-label="Power calculator mode" class="flex gap-2">
      <button
        type="button"
        role="tab"
        data-testid="power-tab-setup"
        aria-selected={activeTab === 'setup'}
        onclick={() => (activeTab = 'setup')}
        class="rounded-md border px-3.5 py-1.5 text-sm font-medium {activeTab === 'setup'
          ? 'border-sky-500 bg-sky-500/20 text-sky-200'
          : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'}"
      >
        Setup Dyno
      </button>
      <button
        type="button"
        role="tab"
        data-testid="power-tab-recommend"
        aria-selected={activeTab === 'recommend'}
        onclick={() => (activeTab = 'recommend')}
        class="rounded-md border px-3.5 py-1.5 text-sm font-medium {activeTab === 'recommend'
          ? 'border-sky-500 bg-sky-500/20 text-sky-200'
          : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'}"
      >
        Build Recommender
      </button>
    </div>

    <div class="flex flex-wrap items-center gap-2">
      <StatusBadge testid="power-provenance-badge" tone="info">
        Model {modelVer}{dataVer ? ` · Data ${dataVer}` : ''}
      </StatusBadge>
      {#if version}
        <button
          type="button"
          data-testid="power-provenance-toggle"
          onclick={() => (showProvenance = !showProvenance)}
          class="rounded-md border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-800"
        >
          {showProvenance ? 'Hide validation' : 'Dyno validation'}
        </button>
      {/if}
    </div>
  </div>

  {#if showProvenance && version}
    <Card title="Snapshot Provenance & Dyno Validation" testid="power-provenance-card">
      <div class="mt-3 grid gap-4 text-xs text-slate-300 sm:grid-cols-2">
        {#if version.validation?.in_game}
          <div class="space-y-1 rounded-lg border border-slate-800 bg-slate-950/60 p-3">
            <p class="font-semibold text-slate-100">
              {version.validation.case ?? 'Validation Case'}
            </p>
            <p class="text-slate-400">{version.validation.method ?? 'In-game dyno comparison'}</p>
            <p class="tabular-nums">
              In-game: {version.validation.in_game.peak_power_hp} hp @
              {version.validation.in_game.peak_power_rpm} rpm ·
              {version.validation.in_game.peak_torque_nm} Nm
            </p>
            {#if version.validation.model}
              <p class="text-emerald-300 tabular-nums">
                Model: {version.validation.model.peak_power_hp} hp @
                {version.validation.model.peak_power_rpm} rpm ·
                {version.validation.model.peak_torque_nm} Nm
              </p>
            {/if}
          </div>
        {/if}
        <div class="space-y-1 rounded-lg border border-slate-800 bg-slate-950/60 p-3">
          <p class="font-semibold text-slate-100">Snapshot Metadata</p>
          <p class="text-slate-400">
            Generated: {version.generated || 'Unknown'} · Model {version.model_version} · Data
            {version.data_version}
          </p>
          {#if Object.keys(version.sources).length > 0}
            <p class="text-slate-400">
              Sources: {Object.keys(version.sources).join(', ')}
            </p>
          {/if}
        </div>
      </div>
    </Card>
  {/if}

  {#if activeTab === 'setup'}
    <div class="grid gap-6 lg:grid-cols-12">
      <Card title="Configuration" testid="power-setup-form-card" className="lg:col-span-5">
        <form
          bind:this={setupFormEl}
          method="post"
          action="?/setup"
          data-testid="power-setup-form"
          class="mt-4 space-y-4"
          use:enhance={onSetupSubmit}
        >
          <div class="space-y-1.5">
            <label for="power-vehicle-search" class="block text-xs font-medium text-slate-300">
              Vehicle (optional chassis & default engine)
            </label>
            <input
              id="power-vehicle-search"
              type="search"
              bind:value={vehicleSearch}
              placeholder="Filter vehicles..."
              class="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100 placeholder:text-slate-500"
            />
            <select
              id="power-vehicle"
              name="vehicle"
              data-testid="power-vehicle-select"
              value={selectedVehicle}
              onchange={(e) => handleVehicleChange(e.currentTarget.value)}
              class="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
            >
              <option value="">Custom / Engine only (no chassis)</option>
              {#each filteredVehicles as v (v.id)}
                <option value={v.id}>
                  {v.name} ({v.default_engine}){v.chassis_kg ? ` · ${v.chassis_kg} kg` : ''}
                </option>
              {/each}
            </select>
          </div>

          <div class="space-y-1.5">
            <div class="flex items-center justify-between gap-2">
              <label for="power-engine" class="block text-xs font-medium text-slate-300">
                Engine
              </label>
              <select
                aria-label="Filter engines by category"
                bind:value={engineCategory}
                class="rounded border border-slate-700 bg-slate-950 px-2 py-0.5 text-xs text-slate-300"
              >
                <option value="all">All types</option>
                <option value="car">Car</option>
                <option value="pickup">Pickup</option>
                <option value="truck">Truck</option>
                <option value="bike">Bike</option>
              </select>
            </div>
            <select
              id="power-engine"
              name="engine"
              data-testid="power-engine-select"
              value={selectedEngine}
              onchange={(e) => handleEngineChange(e.currentTarget.value)}
              class="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
            >
              {#each filteredEngines as eng (eng.id)}
                <option value={eng.id}>
                  {eng.id}{eng.mass_kg ? ` · ${eng.mass_kg} kg` : ''}{eng.cost
                    ? ` · $${formatAmount(eng.cost)}`
                    : ''}
                </option>
              {/each}
            </select>
          </div>

          <div class="space-y-1.5">
            <label for="power-intake" class="block text-xs font-medium text-slate-300">
              Intake
            </label>
            <select
              id="power-intake"
              name="intake"
              data-testid="power-intake-select"
              disabled={isEvSelected}
              value={isEvSelected ? '' : selectedIntake}
              onchange={(e) => (selectedIntakeOverride = e.currentTarget.value)}
              class="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="">Stock intake</option>
              {#each parts.intakes as intake (intake.id)}
                <option value={intake.id}>
                  {intake.id} (slope {intake.slope >= 0 ? '+' : ''}{intake.slope} @ {intake.base_rpm_ratio})
                </option>
              {/each}
            </select>
          </div>

          <div class="space-y-1.5">
            <label for="power-turbo" class="block text-xs font-medium text-slate-300">
              Turbocharger
            </label>
            <select
              id="power-turbo"
              name="turbo"
              data-testid="power-turbo-select"
              disabled={isEvSelected}
              value={isEvSelected ? '' : selectedTurbo}
              onchange={(e) => (selectedTurboOverride = e.currentTarget.value)}
              class="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="">Naturally aspirated (none)</option>
              {#each parts.turbochargers as turbo (turbo.id)}
                <option value={turbo.id}>
                  {turbo.id} (x{turbo.torque_multiplier}{turbo.is_eco ? ' · Eco' : ''})
                </option>
              {/each}
            </select>
          </div>

          {#if isEvSelected}
            <p
              class="rounded-md border border-sky-900 bg-sky-950/40 px-3 py-2 text-xs text-sky-200"
            >
              Electric motor selected — intake and turbocharger slots are disabled.
            </p>
          {/if}

          {#if form?.action === 'setup' && form.error}
            <p role="alert" data-testid="power-setup-error" class="state-error">
              {powerErrorMessage(form.error)}
            </p>
          {/if}

          <button
            type="submit"
            data-testid="power-setup-submit"
            disabled={submittingSetup || !selectedEngine}
            class="w-full rounded-md bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submittingSetup ? 'Computing...' : 'Compute Dyno Output'}
          </button>
        </form>
      </Card>

      <div class="space-y-6 lg:col-span-7">
        {#if activeSetup}
          <Card title="Dyno Output" testid="power-setup-result">
            <div class="mt-2 flex flex-wrap items-center gap-2">
              <StatusBadge tone="ok">{activeSetup.engine_part}</StatusBadge>
              <StatusBadge tone="neutral">{activeSetup.fuel}</StatusBadge>
              {#if activeSetup.vehicle_name}
                <StatusBadge tone="info">{activeSetup.vehicle_name}</StatusBadge>
              {/if}
            </div>

            <div class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div class="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
                <p class="text-xs text-slate-400 uppercase">Peak Power</p>
                <p
                  data-testid="power-result-hp"
                  class="mt-1 text-2xl font-semibold text-emerald-300 tabular-nums"
                >
                  {activeSetup.hp !== null ? `${activeSetup.hp.toFixed(1)} hp` : '—'}
                </p>
                <p class="text-xs text-slate-400 tabular-nums">
                  {#if activeSetup.is_ev}
                    Fixed EV motor rating
                  {:else if activeSetup.peak_power_rpm}
                    @ {formatAmount(activeSetup.peak_power_rpm)} rpm ({activeSetup.peak_power_kw} kW)
                  {/if}
                </p>
              </div>

              <div class="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
                <p class="text-xs text-slate-400 uppercase">Peak Torque</p>
                <p
                  data-testid="power-result-torque"
                  class="mt-1 text-2xl font-semibold text-sky-300 tabular-nums"
                >
                  {activeSetup.is_ev
                    ? 'EV'
                    : activeSetup.peak_torque_nm !== null
                      ? `${activeSetup.peak_torque_nm.toFixed(1)} Nm`
                      : '—'}
                </p>
                <p class="text-xs text-slate-400 tabular-nums">
                  {#if !activeSetup.is_ev && activeSetup.peak_torque_rpm}
                    @ {formatAmount(activeSetup.peak_torque_rpm)} rpm
                  {:else if activeSetup.is_ev}
                    Flat electric torque curve
                  {/if}
                </p>
              </div>

              <div class="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
                <p class="text-xs text-slate-400 uppercase">Weight & PWR</p>
                <p
                  data-testid="power-result-weight"
                  class="mt-1 text-xl font-semibold tabular-nums"
                >
                  {activeSetup.weight_kg !== null
                    ? `${formatAmount(activeSetup.weight_kg)} kg`
                    : '—'}
                </p>
                <p class="text-xs text-slate-400 tabular-nums">
                  {#if activeSetup.power_to_weight !== null}
                    {activeSetup.power_to_weight.toFixed(1)} hp/t
                  {:else if activeSetup.engine_mass_kg !== null}
                    Engine {formatAmount(activeSetup.engine_mass_kg)} kg
                  {:else}
                    Mass unknown
                  {/if}
                </p>
              </div>
            </div>

            <dl class="mt-4 grid gap-2 text-xs text-slate-300 sm:grid-cols-3">
              <div>
                <dt class="text-slate-400">Intake</dt>
                <dd class="font-medium">{activeSetup.intake_part ?? 'Stock'}</dd>
              </div>
              <div>
                <dt class="text-slate-400">Induction</dt>
                <dd class="font-medium">{activeSetup.turbo_part ?? 'Naturally aspirated'}</dd>
              </div>
              <div>
                <dt class="text-slate-400">Part Cost</dt>
                <dd class="font-medium tabular-nums">
                  {activeSetup.cost !== null ? `$${formatAmount(activeSetup.cost)}` : '—'}
                </dd>
              </div>
            </dl>
          </Card>

          {#if powerCurve && torqueCurve && !activeSetup.is_ev}
            <Card title="Dyno Power & Torque Curve" testid="power-dyno-chart">
              <div class="mt-3 grid gap-4 sm:grid-cols-2">
                <div>
                  <div class="mb-1 flex items-center justify-between text-xs">
                    <span class="font-medium text-amber-300">Power (hp)</span>
                    <span class="text-slate-400 tabular-nums">Peak {powerCurve.max} hp</span>
                  </div>
                  <svg
                    role="img"
                    aria-label="Power curve in horsepower across RPM"
                    viewBox="0 0 320 110"
                    class="h-28 w-full rounded border border-slate-800 bg-slate-950/70"
                    preserveAspectRatio="none"
                  >
                    <polyline
                      points={powerCurve.polyline}
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      vector-effect="non-scaling-stroke"
                      class="text-amber-400"
                    />
                  </svg>
                  <div class="mt-1 flex justify-between text-[11px] text-slate-400 tabular-nums">
                    <span>0 rpm</span>
                    <span>{formatAmount(powerCurve.maxRpm)} rpm</span>
                  </div>
                </div>

                <div>
                  <div class="mb-1 flex items-center justify-between text-xs">
                    <span class="font-medium text-sky-300">Torque (Nm)</span>
                    <span class="text-slate-400 tabular-nums">Peak {torqueCurve.max} Nm</span>
                  </div>
                  <svg
                    role="img"
                    aria-label="Torque curve in Newton-meters across RPM"
                    viewBox="0 0 320 110"
                    class="h-28 w-full rounded border border-slate-800 bg-slate-950/70"
                    preserveAspectRatio="none"
                  >
                    <polyline
                      points={torqueCurve.polyline}
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      vector-effect="non-scaling-stroke"
                      class="text-sky-400"
                    />
                  </svg>
                  <div class="mt-1 flex justify-between text-[11px] text-slate-400 tabular-nums">
                    <span>0 rpm</span>
                    <span>{formatAmount(torqueCurve.maxRpm)} rpm</span>
                  </div>
                </div>
              </div>
            </Card>
          {/if}
        {:else}
          <Card title="Dyno Output">
            <EmptyState
              testid="power-setup-empty"
              message="Select a vehicle or engine to calculate power and torque."
            />
          </Card>
        {/if}
      </div>
    </div>
  {:else}
    <div class="space-y-6">
      <Card title="Target-Class Build Recommender" testid="power-recommend-form-card">
        <form
          method="post"
          action="?/recommend"
          data-testid="power-recommend-form"
          class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          use:enhance={onRecommendSubmit}
        >
          <input type="hidden" name="target_mode" value={targetMode} />

          <div class="space-y-1.5">
            <div class="flex items-center justify-between">
              <label for="rec-target" class="text-xs font-medium text-slate-300">Target</label>
              {#if classes.length > 0}
                <button
                  type="button"
                  onclick={() => (targetMode = targetMode === 'hp' ? 'class' : 'hp')}
                  class="text-xs text-sky-400 hover:underline"
                >
                  {targetMode === 'hp' ? 'Use TT Class' : 'Use Custom HP'}
                </button>
              {/if}
            </div>
            {#if targetMode === 'class' && classes.length > 0}
              <select
                id="rec-target"
                name="target_class"
                data-testid="power-rec-class"
                bind:value={targetClass}
                class="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
              >
                <option value="">Select TT Class...</option>
                {#each classes as cls (cls.id)}
                  <option value={cls.name}>{cls.name} ({cls.max_hp} hp)</option>
                {/each}
              </select>
            {:else}
              <input
                id="rec-target"
                name="target_hp"
                type="number"
                min="5"
                max="5000"
                step="1"
                data-testid="power-rec-hp"
                bind:value={targetHp}
                placeholder="e.g. 300"
                class="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 tabular-nums"
              />
            {/if}
          </div>

          <div class="space-y-1.5">
            <label for="rec-branch" class="block text-xs font-medium text-slate-300">
              Induction Branch
            </label>
            <select
              id="rec-branch"
              name="branch"
              bind:value={branch}
              class="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
            >
              <option value="all">Any induction</option>
              <option value="na">Naturally Aspirated (NA)</option>
              <option value="turbo">Turbocharged</option>
              <option value="eco">Eco Turbo</option>
              <option value="ev">Electric (EV)</option>
            </select>
          </div>

          <div class="space-y-1.5">
            <label for="rec-category" class="block text-xs font-medium text-slate-300">
              Engine Category
            </label>
            <select
              id="rec-category"
              name="category"
              bind:value={recCategory}
              class="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
            >
              <option value="">All categories</option>
              <option value="car">Car</option>
              <option value="pickup">Pickup</option>
              <option value="truck">Truck</option>
              <option value="bike">Bike</option>
            </select>
          </div>

          <div class="space-y-1.5">
            <label for="rec-min-mass" class="block text-xs font-medium text-slate-300">
              Min Engine Mass (kg)
            </label>
            <input
              id="rec-min-mass"
              name="min_mass"
              type="number"
              min="0"
              bind:value={minMass}
              placeholder="Optional"
              class="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 tabular-nums"
            />
          </div>

          <div class="space-y-1.5">
            <label for="rec-max-mass" class="block text-xs font-medium text-slate-300">
              Max Engine Mass (kg)
            </label>
            <input
              id="rec-max-mass"
              name="max_mass"
              type="number"
              min="0"
              bind:value={maxMass}
              placeholder="Optional"
              class="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 tabular-nums"
            />
          </div>

          <div class="space-y-1.5">
            <label for="rec-sort" class="block text-xs font-medium text-slate-300">Sort By</label>
            <div class="flex gap-2">
              <select
                id="rec-sort"
                name="sort"
                bind:value={sortBy}
                class="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
              >
                <option value="closeness">Closest HP</option>
                <option value="torque">Highest Torque</option>
                <option value="cost">Lowest Cost</option>
              </select>
              <button
                type="submit"
                data-testid="power-rec-submit"
                disabled={submittingRecommend}
                class="shrink-0 rounded-md bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-50"
              >
                {submittingRecommend ? 'Searching...' : 'Find'}
              </button>
            </div>
          </div>

          {#if form?.action === 'recommend' && form.error}
            <p
              role="alert"
              data-testid="power-rec-error"
              class="state-error sm:col-span-2 lg:col-span-3"
            >
              {powerErrorMessage(form.error)}
            </p>
          {/if}
        </form>
      </Card>

      {#if activeRecommend}
        <Card
          title={`Builds near ${activeRecommend.target_hp} hp${activeRecommend.target_class ? ` (${activeRecommend.target_class})` : ''}`}
          testid="power-recommend-results"
        >
          {#if activeRecommend.results.length === 0}
            <div class="mt-3">
              <EmptyState
                testid="power-recommend-empty"
                message="No combinations peaked within ±4 hp. Try another branch or widen weight filters."
              />
            </div>
          {:else}
            <div class="mt-4">
              <Table caption="Recommended engine builds" testid="power-recommend-table">
                <thead>
                  <tr>
                    <th scope="col">Engine</th>
                    <th scope="col">Intake</th>
                    <th scope="col">Turbo</th>
                    <th scope="col">Power</th>
                    <th scope="col">Torque</th>
                    <th scope="col">Mass</th>
                    <th scope="col">Cost</th>
                    <th scope="col"><span class="sr-only">Action</span></th>
                  </tr>
                </thead>
                <tbody>
                  {#each activeRecommend.results as hit, idx (`${hit.engine_part}-${hit.intake_part}-${hit.turbo_part}-${idx}`)}
                    <tr>
                      <td class="font-medium text-slate-100">{hit.engine_part}</td>
                      <td class="text-slate-300">{hit.intake_part ?? 'Stock'}</td>
                      <td class="text-slate-300">{hit.turbo_part ?? 'NA'}</td>
                      <td class="text-emerald-300 tabular-nums">
                        {hit.peak_power_hp.toFixed(1)} hp
                      </td>
                      <td class="text-sky-300 tabular-nums">{hit.peak_torque_nm.toFixed(0)} Nm</td>
                      <td class="text-slate-300 tabular-nums">{hit.mass_kg} kg</td>
                      <td class="text-slate-300 tabular-nums">${formatAmount(hit.cost)}</td>
                      <td class="text-right">
                        <button
                          type="button"
                          onclick={() => loadBuildIntoDyno(hit)}
                          class="rounded border border-slate-700 px-2.5 py-1 text-xs font-medium text-sky-300 hover:bg-slate-800"
                        >
                          Load in Dyno
                        </button>
                      </td>
                    </tr>
                  {/each}
                </tbody>
              </Table>
            </div>
          {/if}
        </Card>
      {/if}
    </div>
  {/if}
</div>
