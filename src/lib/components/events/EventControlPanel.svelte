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
      <div class="text-fg-secondary space-y-3 text-xs">
        <dl class="border-rule-strong bg-panel grid grid-cols-2 gap-3 border-l-2 p-3">
          <div>
            <dt class="text-fg-muted">Track</dt>
            <dd class="text-fg font-medium">
              {detail.race_setup?.track_name ?? 'Custom route'}
            </dd>
          </div>
          <div>
            <dt class="text-fg-muted">Format</dt>
            <dd class="text-fg font-mono font-medium tabular-nums">
              {detail.race_setup?.num_laps ?? 0} laps · {detail.race_setup?.num_sections ?? 0} sections
            </dd>
          </div>
          {#if detail.race_setup?.max_hp}
            <div>
              <dt class="text-fg-muted">Power cap</dt>
              <dd class="text-warn font-mono font-medium tabular-nums">
                {detail.race_setup.max_hp} HP
              </dd>
            </div>
          {/if}
          <div>
            <dt class="text-fg-muted">Race legality</dt>
            <dd class="font-semibold {legality === 'illegal' ? 'text-danger' : 'text-ok'}">
              {legality === 'illegal' ? 'Illegal' : 'Legal'}
            </dd>
          </div>
        </dl>

        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="control-setup-btn"
            disabled={isBusy}
            onclick={() => (setupModalOpen = true)}
            class="btn-primary text-xs"
          >
            {busyAction === 'setup' ? 'Setting up…' : 'Confirm & Setup Event'}
          </button>

          <button
            type="button"
            data-testid="control-legality-btn"
            disabled={isBusy}
            onclick={() => (legalityModalOpen = true)}
            class="rounded-[2px] border px-3 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 {legality ===
            'illegal'
              ? 'border-ok-line bg-ok-soft text-ok hover:bg-hover'
              : 'border-danger-line bg-danger-soft text-danger hover:bg-hover'}"
          >
            {legality === 'illegal' ? 'Mark as Legal' : 'Mark as Illegal'}
          </button>
        </div>
      </div>
    </Card>

    <Card title="2. Starting Grid" testid="control-card-grid">
      <div class="text-fg-secondary space-y-3 text-xs">
        <p class="text-fg-muted">
          Arrange joined drivers onto road-aligned starting grid slots. Optionally seed grid order
          from a previous finished event ID or <span class="text-fg font-mono">last</span>.
        </p>
        <div class="flex flex-wrap items-end gap-2">
          <label class="flex-1 space-y-1">
            <span class="text-fg-muted block">Previous event ID (optional)</span>
            <input
              type="text"
              data-testid="control-grid-event-input"
              bind:value={gridEventId}
              placeholder="e.g. 225 or last"
              class="input-field placeholder:text-fg-muted w-full font-mono text-xs"
            />
          </label>
          <button
            type="button"
            data-testid="control-grid-btn"
            disabled={isBusy}
            onclick={() => (gridModalOpen = true)}
            class="btn-primary text-xs"
          >
            {busyAction === 'grid' ? 'Gridding…' : 'Auto Grid'}
          </button>
        </div>
      </div>
    </Card>

    <Card title="3. Countdown Start" testid="control-card-countdown">
      <div class="text-fg-secondary space-y-3 text-xs">
        <div class="flex flex-wrap items-center gap-2">
          {#each [3, 5, 10, 15, 30] as preset (preset)}
            <button
              type="button"
              onclick={() => (countdownSeconds = preset)}
              class="rounded-[2px] border px-2 py-1 font-mono text-[11px] tabular-nums transition {countdownSeconds ===
              preset
                ? 'border-accent bg-accent-soft text-accent'
                : 'border-rule bg-panel text-fg-secondary hover:bg-hover hover:text-fg'}"
            >
              {preset}s
            </button>
          {/each}
        </div>
        <div class="flex flex-wrap items-end gap-2">
          <label class="flex-1 space-y-1">
            <span class="text-fg-muted block">Countdown duration (3–30 s)</span>
            <input
              type="number"
              min="3"
              max="30"
              step="1"
              data-testid="control-countdown-input"
              bind:value={countdownSeconds}
              class="input-field w-full font-mono text-xs tabular-nums"
            />
          </label>
          <button
            type="button"
            data-testid="control-countdown-btn"
            disabled={isBusy || !countdownValid}
            onclick={() => void onControl('countdown', { countdown_seconds: countdownSeconds })}
            class="btn-primary text-xs"
          >
            {busyAction === 'countdown' ? 'Starting…' : `Start ${countdownSeconds}s Countdown`}
          </button>
        </div>
      </div>
    </Card>

    <Card title="4. Staggered Start" testid="control-card-staggered">
      <div class="text-fg-secondary space-y-3 text-xs">
        <div class="flex flex-wrap items-center gap-2">
          {#each [5, 10, 20, 30, 60] as preset (preset)}
            <button
              type="button"
              onclick={() => (staggerDelaySeconds = preset)}
              class="rounded-[2px] border px-2 py-1 font-mono text-[11px] tabular-nums transition {staggerDelaySeconds ===
              preset
                ? 'border-warn-line bg-warn-soft text-warn'
                : 'border-rule bg-panel text-fg-secondary hover:bg-hover hover:text-fg'}"
            >
              {preset}s
            </button>
          {/each}
        </div>
        <div class="flex flex-wrap items-end gap-2">
          <label class="flex-1 space-y-1">
            <span class="text-fg-muted block">Release interval per driver (1–60 s)</span>
            <input
              type="number"
              min="1"
              max="60"
              step="1"
              data-testid="control-stagger-input"
              bind:value={staggerDelaySeconds}
              class="input-field w-full font-mono text-xs tabular-nums"
            />
          </label>
          <button
            type="button"
            data-testid="control-stagger-btn"
            disabled={isBusy || !staggerValid}
            onclick={() => (staggerModalOpen = true)}
            class="btn-danger text-xs"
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
      class="border-l-2 px-3.5 py-2.5 text-xs {feedback.ok
        ? 'border-ok bg-ok-soft text-ok'
        : 'border-danger bg-danger-soft text-danger'}"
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
  title={nextLegality === 'illegal' ? 'Mark event as illegal?' : 'Mark event as legal?'}
  description={nextLegality === 'illegal'
    ? 'Illegal races enforce start-line disqualification, the 60-second police broadcast, and race Wanted stars.'
    : 'Legal races remove underground criminal enforcement and Wanted stars.'}
  confirmLabel={nextLegality === 'illegal' ? 'Mark Illegal' : 'Mark Legal'}
  tone={nextLegality === 'illegal' ? 'danger' : 'primary'}
  busy={busyAction === 'legality'}
  onConfirm={confirmLegality}
>
  <label class="text-fg-secondary flex items-center gap-2 text-xs">
    <input
      type="checkbox"
      bind:checked={announceLegality}
      class="border-rule-strong bg-sunk accent-accent h-4 w-4 rounded-[2px] border"
    />
    Announce legality change in in-game chat
  </label>
</ConfirmModal>
