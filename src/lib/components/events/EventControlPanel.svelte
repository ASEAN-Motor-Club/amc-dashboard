<script lang="ts">
  import type {
    EventControlAction,
    EventDetailResponse,
    EventLegality,
  } from '$lib/api/types/events';
  import Card from '$lib/components/ui/Card.svelte';
  import ConfirmModal from '$lib/components/ui/ConfirmModal.svelte';

  let {
    detail,
    legality,
    busyAction = null,
    feedback = null,
    onControl,
    onToggleLegality,
  }: {
    detail: EventDetailResponse;
    legality: EventLegality;
    busyAction?: EventControlAction | 'legality' | null;
    feedback?: { ok: boolean; message: string } | null;
    onControl: (
      action: EventControlAction,
      params?: {
        countdown_seconds?: number;
        stagger_delay_seconds?: number;
        grid_event_id?: string;
      },
    ) => void | Promise<void>;
    onToggleLegality: (nextLegality: EventLegality, announce: boolean) => void | Promise<void>;
  } = $props();

  let countdownSeconds = $state<number>(5);
  let staggerDelaySeconds = $state<number>(20);
  let gridEventId = $state<string>('');

  let setupModalOpen = $state<boolean>(false);
  let gridModalOpen = $state<boolean>(false);
  let staggerModalOpen = $state<boolean>(false);
  let legalityModalOpen = $state<boolean>(false);
  let announceLegality = $state<boolean>(true);

  const isBusy = $derived(busyAction !== null);
  const nextLegality = $derived<EventLegality>(legality === 'illegal' ? 'legal' : 'illegal');
  const countdownValid = $derived(
    Number.isInteger(countdownSeconds) && countdownSeconds >= 3 && countdownSeconds <= 30,
  );
  const staggerValid = $derived(
    Number.isFinite(staggerDelaySeconds) && staggerDelaySeconds >= 1 && staggerDelaySeconds <= 60,
  );

  async function confirmSetup(): Promise<void> {
    setupModalOpen = false;
    await onControl('setup');
  }

  async function confirmGrid(): Promise<void> {
    gridModalOpen = false;
    await onControl('grid', gridEventId.trim() ? { grid_event_id: gridEventId.trim() } : {});
  }

  async function confirmStaggered(): Promise<void> {
    staggerModalOpen = false;
    await onControl('staggered', { stagger_delay_seconds: staggerDelaySeconds });
  }

  async function confirmLegality(): Promise<void> {
    legalityModalOpen = false;
    await onToggleLegality(nextLegality, announceLegality);
  }
</script>

<div class="space-y-4" data-testid="event-control-panel">
  <div class="grid gap-4 lg:grid-cols-2">
    <Card title="1. Setup & Track Confirmation" testid="control-card-setup">
      <div class="space-y-3 text-xs text-slate-300">
        <dl class="grid grid-cols-2 gap-2 rounded-lg border border-slate-800 bg-slate-950/60 p-3">
          <div>
            <dt class="text-slate-400">Track</dt>
            <dd class="font-medium text-slate-100">
              {detail.race_setup?.track_name ?? 'Custom route'}
            </dd>
          </div>
          <div>
            <dt class="text-slate-400">Format</dt>
            <dd class="font-medium text-slate-100 tabular-nums">
              {detail.race_setup?.num_laps ?? 0} laps · {detail.race_setup?.num_sections ?? 0} sections
            </dd>
          </div>
          {#if detail.race_setup?.max_hp}
            <div>
              <dt class="text-slate-400">Power Cap</dt>
              <dd class="font-medium text-amber-200 tabular-nums">{detail.race_setup.max_hp} HP</dd>
            </div>
          {/if}
          <div>
            <dt class="text-slate-400">Race Legality</dt>
            <dd
              class="font-semibold {legality === 'illegal' ? 'text-rose-300' : 'text-emerald-300'}"
            >
              {legality.toUpperCase()}
            </dd>
          </div>
        </dl>

        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="control-setup-btn"
            disabled={isBusy}
            onclick={() => (setupModalOpen = true)}
            class="rounded-md bg-sky-500 px-3 py-1.5 text-xs font-semibold text-sky-950 hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busyAction === 'setup' ? 'Setting up…' : 'Confirm & Setup Event'}
          </button>

          <button
            type="button"
            data-testid="control-legality-btn"
            disabled={isBusy}
            onclick={() => (legalityModalOpen = true)}
            class="rounded-md border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 {legality ===
            'illegal'
              ? 'border-emerald-700 bg-emerald-950/60 text-emerald-200 hover:bg-emerald-900/60'
              : 'border-rose-700 bg-rose-950/60 text-rose-200 hover:bg-rose-900/60'}"
          >
            {legality === 'illegal' ? 'Mark as Legal' : 'Mark as Illegal'}
          </button>
        </div>
      </div>
    </Card>

    <Card title="2. Starting Grid" testid="control-card-grid">
      <div class="space-y-3 text-xs text-slate-300">
        <p class="text-slate-400">
          Arrange joined drivers onto road-aligned starting grid slots. Optionally seed grid order
          from a previous finished event ID or <span class="font-mono text-slate-200">last</span>.
        </p>
        <div class="flex flex-wrap items-end gap-2">
          <label class="flex-1 space-y-1">
            <span class="block text-slate-400">Previous Event ID (optional)</span>
            <input
              type="text"
              data-testid="control-grid-event-input"
              bind:value={gridEventId}
              placeholder="e.g. 225 or last"
              class="w-full rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600"
            />
          </label>
          <button
            type="button"
            data-testid="control-grid-btn"
            disabled={isBusy}
            onclick={() => (gridModalOpen = true)}
            class="rounded-md bg-indigo-500 px-3 py-1.5 text-xs font-semibold text-indigo-950 hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busyAction === 'grid' ? 'Gridding…' : 'Auto Grid'}
          </button>
        </div>
      </div>
    </Card>

    <Card title="3. Countdown Start" testid="control-card-countdown">
      <div class="space-y-3 text-xs text-slate-300">
        <div class="flex flex-wrap items-center gap-2">
          {#each [3, 5, 10, 15, 30] as preset (preset)}
            <button
              type="button"
              onclick={() => (countdownSeconds = preset)}
              class="rounded border px-2 py-1 text-[11px] tabular-nums transition {countdownSeconds ===
              preset
                ? 'border-sky-500 bg-sky-500/20 text-sky-200'
                : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'}"
            >
              {preset}s
            </button>
          {/each}
        </div>
        <div class="flex flex-wrap items-end gap-2">
          <label class="flex-1 space-y-1">
            <span class="block text-slate-400">Countdown duration (3–30 s)</span>
            <input
              type="number"
              min="3"
              max="30"
              step="1"
              data-testid="control-countdown-input"
              bind:value={countdownSeconds}
              class="w-full rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 tabular-nums"
            />
          </label>
          <button
            type="button"
            data-testid="control-countdown-btn"
            disabled={isBusy || !countdownValid}
            onclick={() => void onControl('countdown', { countdown_seconds: countdownSeconds })}
            class="rounded-md bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-emerald-950 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busyAction === 'countdown' ? 'Starting…' : `Start ${countdownSeconds}s Countdown`}
          </button>
        </div>
      </div>
    </Card>

    <Card title="4. Staggered Start" testid="control-card-staggered">
      <div class="space-y-3 text-xs text-slate-300">
        <div class="flex flex-wrap items-center gap-2">
          {#each [5, 10, 20, 30, 60] as preset (preset)}
            <button
              type="button"
              onclick={() => (staggerDelaySeconds = preset)}
              class="rounded border px-2 py-1 text-[11px] tabular-nums transition {staggerDelaySeconds ===
              preset
                ? 'border-amber-500 bg-amber-500/20 text-amber-200'
                : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'}"
            >
              {preset}s
            </button>
          {/each}
        </div>
        <div class="flex flex-wrap items-end gap-2">
          <label class="flex-1 space-y-1">
            <span class="block text-slate-400">Release interval per driver (1–60 s)</span>
            <input
              type="number"
              min="1"
              max="60"
              step="1"
              data-testid="control-stagger-input"
              bind:value={staggerDelaySeconds}
              class="w-full rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 tabular-nums"
            />
          </label>
          <button
            type="button"
            data-testid="control-stagger-btn"
            disabled={isBusy || !staggerValid}
            onclick={() => (staggerModalOpen = true)}
            class="rounded-md bg-amber-500 px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busyAction === 'staggered' ? 'Launching…' : 'Launch Staggered Start'}
          </button>
        </div>
      </div>
    </Card>
  </div>

  {#if feedback}
    <p
      role={feedback.ok ? 'status' : 'alert'}
      data-testid="control-feedback"
      class="rounded-lg border px-3 py-2 text-xs {feedback.ok
        ? 'border-emerald-800 bg-emerald-950/50 text-emerald-200'
        : 'border-rose-800 bg-rose-950/50 text-rose-200'}"
    >
      {feedback.message}
    </p>
  {/if}
</div>

<ConfirmModal
  bind:open={setupModalOpen}
  title="Confirm event setup?"
  description={`Push "${detail.name}" (${detail.race_setup?.track_name ?? 'custom route'}) to the game server in Ready state.`}
  confirmLabel="Setup Event"
  tone="primary"
  busy={busyAction === 'setup'}
  onConfirm={confirmSetup}
/>

<ConfirmModal
  bind:open={gridModalOpen}
  title="Arrange starting grid?"
  description={gridEventId.trim()
    ? `Teleport drivers onto the starting grid ordered by finished event "${gridEventId.trim()}".`
    : 'Teleport all joined drivers onto the road-aligned starting grid.'}
  confirmLabel="Auto Grid"
  tone="primary"
  busy={busyAction === 'grid'}
  onConfirm={confirmGrid}
/>

<ConfirmModal
  bind:open={staggerModalOpen}
  title="Start staggered launch?"
  description={`Announce a 30-second briefing and release drivers one by one every ${staggerDelaySeconds} seconds.`}
  confirmLabel="Start Staggered"
  tone="danger"
  busy={busyAction === 'staggered'}
  onConfirm={confirmStaggered}
/>

<ConfirmModal
  bind:open={legalityModalOpen}
  title={nextLegality === 'illegal' ? 'Mark event as ILLEGAL?' : 'Mark event as LEGAL?'}
  description={nextLegality === 'illegal'
    ? 'Illegal races enforce start-line disqualification, the 60-second police broadcast, and race Wanted stars.'
    : 'Legal races remove underground criminal enforcement and Wanted stars.'}
  confirmLabel={nextLegality === 'illegal' ? 'Mark Illegal' : 'Mark Legal'}
  tone={nextLegality === 'illegal' ? 'danger' : 'primary'}
  busy={busyAction === 'legality'}
  onConfirm={confirmLegality}
>
  <label class="flex items-center gap-2 text-xs text-slate-300">
    <input
      type="checkbox"
      bind:checked={announceLegality}
      class="h-4 w-4 rounded border-slate-700 bg-slate-950 text-sky-500"
    />
    Announce legality change in in-game chat
  </label>
</ConfirmModal>
