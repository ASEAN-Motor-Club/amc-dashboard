<script lang="ts">
  import { enhance } from '$app/forms';
  import type { SubmitFunction } from '@sveltejs/kit';
  import type { RepairStatus } from '$lib/api/types/rescue';
  import Card from '$lib/components/ui/Card.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import { assistanceErrorMessage } from './assistanceErrors';

  export interface RepairFormState {
    action?: string;
    success?: boolean;
    error?: string;
    countdown_seconds?: number;
  }

  let {
    online,
    repair,
    form = null,
  }: {
    online: boolean;
    repair: RepairStatus;
    form?: RepairFormState | null;
  } = $props();

  let submitting = $state(false);

  const countdownActive = $derived(
    repair.countdown_active || (form?.action === 'triggerRepair' && Boolean(form.success)),
  );
  const canRepair = $derived(online && repair.in_active_event && !countdownActive && !submitting);

  const repairError = $derived(form?.action === 'triggerRepair' ? form.error : undefined);
  const repairSuccess = $derived(form?.action === 'triggerRepair' && Boolean(form.success));

  const onRepairSubmit: SubmitFunction = () => {
    submitting = true;
    return async ({ update }) => {
      try {
        await update();
      } finally {
        submitting = false;
      }
    };
  };
</script>

<Card title="Event Vehicle Repair" testid="repair-panel">
  <div class="mt-4 space-y-4">
    <div class="flex flex-wrap items-center gap-2.5">
      <StatusBadge
        testid="repair-event-badge"
        tone={repair.in_active_event ? 'ok' : 'neutral'}
        label={repair.in_active_event
          ? `Active event: ${repair.active_event_name ?? 'Joined'}`
          : 'Not in an active event'}
      />
      {#if countdownActive}
        <StatusBadge testid="repair-countdown-badge" tone="info" label="Countdown running" />
      {/if}
    </div>

    <p class="text-sm text-slate-300">
      Field repair fixes damaged vehicle parts while you are competing in an active race or club
      event. Outside of events, visit a garage or request a rescue.
    </p>

    <div role="note" data-testid="repair-stationary-warning" class="state-warning">
      <strong>Stay stationary:</strong> A 5-second countdown runs in-game. Moving more than 2 metres or
      leaving the event cancels the repair automatically.
    </div>

    {#if repairError}
      <p role="alert" data-testid="repair-error" class="state-error">
        {assistanceErrorMessage(repairError)}
      </p>
    {/if}

    {#if repairSuccess}
      <p
        role="status"
        data-testid="repair-success"
        class="rounded-md border border-emerald-900 bg-emerald-950/40 px-3 py-2 text-sm text-emerald-200"
      >
        Repair countdown started ({form?.countdown_seconds ?? 5}s). Hold still in-game!
      </p>
    {/if}

    <form method="post" action="?/triggerRepair" use:enhance={onRepairSubmit}>
      <button
        type="submit"
        data-testid="repair-trigger-submit"
        disabled={!canRepair}
        aria-busy={submitting}
        class="rounded-md bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {#if submitting}
          Starting…
        {:else if countdownActive}
          Countdown Running…
        {:else}
          Trigger Event Repair
        {/if}
      </button>
    </form>
  </div>
</Card>
