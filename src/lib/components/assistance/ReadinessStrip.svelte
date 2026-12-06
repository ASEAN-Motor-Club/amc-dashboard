<script lang="ts">
  import { enhance } from '$app/forms';
  import type { SubmitFunction } from '@sveltejs/kit';
  import type { AssistanceStatusResponse } from '$lib/api/types/rescue';
  import ConfirmModal from '$lib/components/ui/ConfirmModal.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import { assistanceErrorMessage } from './assistanceErrors';

  export interface RpModeFormState {
    action?: string;
    success?: boolean;
    error?: string;
    rp_mode?: boolean;
    remaining_minutes?: number;
  }

  let {
    status,
    form = null,
  }: {
    status: AssistanceStatusResponse;
    form?: RpModeFormState | null;
  } = $props();

  let confirmOpen = $state(false);
  let submitting = $state(false);
  let rpFormEl: HTMLFormElement | undefined = $state();

  const rpError = $derived(form?.action === 'toggleRpMode' ? form.error : undefined);
  const rpSuccess = $derived(form?.action === 'toggleRpMode' && Boolean(form.success));
  const disableLocked = $derived(status.rp_mode && status.rp_cooldown_remaining_minutes > 0);
  const nextEnabled = $derived(!status.rp_mode);

  const onRpSubmit: SubmitFunction = () => {
    submitting = true;
    return async ({ update }) => {
      try {
        await update();
      } finally {
        submitting = false;
        confirmOpen = false;
      }
    };
  };

  function submitToggle(): void {
    confirmOpen = false;
    rpFormEl?.requestSubmit();
  }
</script>

<section aria-label="Character readiness" data-testid="readiness-strip" class="card space-y-4">
  <div class="flex flex-wrap items-center justify-between gap-4">
    <div class="flex flex-wrap items-center gap-2.5">
      <StatusBadge
        testid="readiness-online"
        tone={status.online ? 'ok' : 'warn'}
        label={status.online ? 'Online' : 'Offline'}
      />
      <StatusBadge
        testid="readiness-rp"
        tone={status.rp_mode ? 'info' : 'neutral'}
        label={status.rp_mode ? 'RP Mode: ON [R]' : 'RP Mode: OFF'}
      />
      <StatusBadge
        testid="readiness-vehicle"
        tone={status.refuel.in_vehicle ? 'ok' : 'neutral'}
        label={status.refuel.in_vehicle
          ? `Vehicle: ${status.refuel.fuel_label ?? 'Ready'}`
          : 'No active vehicle'}
      />
      {#if status.open_rescues_count > 0}
        <StatusBadge
          testid="readiness-open-rescues"
          tone="warn"
          label={`${status.open_rescues_count} open rescue${status.open_rescues_count === 1 ? '' : 's'}`}
        />
      {/if}
    </div>

    <div class="flex items-center gap-3">
      {#if disableLocked}
        <span data-testid="rp-cooldown-note" class="text-xs text-amber-300 tabular-nums">
          RP unlock in {status.rp_cooldown_remaining_minutes}m
        </span>
      {/if}
      <button
        type="button"
        data-testid="rp-mode-trigger"
        disabled={submitting || disableLocked}
        onclick={() => (confirmOpen = true)}
        class="rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-100 hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {status.rp_mode ? 'Disable RP Mode' : 'Enable RP Mode'}
      </button>
    </div>
  </div>

  {#if rpError}
    <p role="alert" data-testid="rp-mode-error" class="state-error">
      {assistanceErrorMessage(rpError)}
      {#if form?.remaining_minutes}
        ({form.remaining_minutes}m remaining)
      {/if}
    </p>
  {:else if rpSuccess}
    <p
      role="status"
      data-testid="rp-mode-success"
      class="rounded-md border border-emerald-900 bg-emerald-950/40 px-3 py-2 text-sm text-emerald-200"
    >
      RP Mode {form?.rp_mode ? 'enabled' : 'disabled'}.
    </p>
  {/if}

  <form
    bind:this={rpFormEl}
    method="post"
    action="?/toggleRpMode"
    class="hidden"
    use:enhance={onRpSubmit}
  >
    <input type="hidden" name="enabled" value={nextEnabled ? 'true' : 'false'} />
  </form>

  <ConfirmModal
    bind:open={confirmOpen}
    title={nextEnabled ? 'Enable RP Mode?' : 'Disable RP Mode?'}
    tone={nextEnabled ? 'primary' : 'danger'}
    confirmLabel={nextEnabled ? 'Enable RP Mode' : 'Disable RP Mode'}
    busy={submitting}
    onConfirm={submitToggle}
  >
    {#if nextEnabled}
      <p class="text-slate-300">RP mode enforces realistic driving rules for at least 1 hour:</p>
      <ul class="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-400">
        <li>On-call refuel, roadside recovery, teleporting, and autopilot are disabled.</li>
        <li>Your currently spawned personal vehicles will be despawned.</li>
        <li>
          The <span class="font-semibold text-slate-200">[R]</span> tag will be added to your name.
        </li>
      </ul>
    {:else}
      <p class="text-slate-300">
        Disable RP mode and restore standard roadside recovery, teleport, and on-call refuel access?
      </p>
    {/if}
  </ConfirmModal>
</section>
