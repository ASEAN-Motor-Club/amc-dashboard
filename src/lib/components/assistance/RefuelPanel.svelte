<script lang="ts">
  import { enhance } from '$app/forms';
  import type { SubmitFunction } from '@sveltejs/kit';
  import type { RefuelDispatchResponse, RefuelStatus } from '$lib/api/types/rescue';
  import Card from '$lib/components/ui/Card.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import { formatAmount } from '$lib/format';
  import { assistanceErrorMessage } from './assistanceErrors';

  export interface RefuelFormState {
    action?: string;
    success?: boolean;
    error?: string;
    attemptId?: string;
    nextAttemptId?: string;
    refuel?: RefuelDispatchResponse;
  }

  let {
    online,
    refuel,
    attemptId,
    form = null,
  }: {
    online: boolean;
    refuel: RefuelStatus;
    attemptId: string;
    form?: RefuelFormState | null;
  } = $props();

  let submitting = $state(false);
  let clientAttemptId = $state<string | null>(null);

  const effectiveAttemptId = $derived(
    clientAttemptId ??
      (form?.action === 'dispatchRefuel' ? (form.nextAttemptId ?? form.attemptId) : undefined) ??
      attemptId,
  );

  const fuelPercent = $derived(
    refuel.fuel_now !== null && refuel.capacity && refuel.capacity > 0
      ? Math.max(0, Math.min(100, Math.round((refuel.fuel_now / refuel.capacity) * 100)))
      : 0,
  );

  const canDispatch = $derived(
    online &&
      !refuel.rp_blocked &&
      refuel.in_vehicle &&
      !refuel.already_full &&
      refuel.can_afford &&
      !submitting,
  );

  const refuelError = $derived(form?.action === 'dispatchRefuel' ? form.error : undefined);
  const refuelSuccess = $derived(
    form?.action === 'dispatchRefuel' && Boolean(form.success) ? form.refuel : null,
  );

  const onDispatchSubmit: SubmitFunction = () => {
    submitting = true;
    return async ({ result, update }) => {
      try {
        if (result.type === 'success' || result.type === 'failure') {
          clientAttemptId = crypto.randomUUID();
        }
        await update();
      } finally {
        submitting = false;
      }
    };
  };
</script>

<Card title="On-Call Refuel Truck" testid="refuel-panel">
  <div class="mt-4 space-y-4">
    {#if refuel.rp_blocked}
      <div role="alert" data-testid="refuel-rp-blocked" class="state-warning">
        On-call refuelling is unavailable in RP mode — find a pump in-game, or call for rescue.
      </div>
    {/if}

    {#if !online}
      <p data-testid="refuel-offline" class="text-fg-muted text-sm">
        Your character is offline. Enter a vehicle in-game to inspect fuel and request refuelling.
      </p>
    {:else if !refuel.in_vehicle}
      <p data-testid="refuel-no-vehicle" class="text-fg-muted text-sm">
        No active vehicle detected. Get inside a vehicle in-game for a live fuel quote.
      </p>
    {:else}
      <div class="space-y-2">
        <div class="flex flex-wrap items-center justify-between gap-2 text-sm">
          <div class="flex items-center gap-2">
            <span class="text-fg-secondary">Tank level</span>
            {#if refuel.fuel_label}
              <StatusBadge testid="refuel-fuel-label" tone="info" label={refuel.fuel_label} />
            {/if}
          </div>
          <span
            data-testid="refuel-tank-readout"
            class="text-fg font-mono font-medium tabular-nums"
          >
            {refuel.fuel_now?.toFixed(1) ?? '0.0'} / {refuel.capacity?.toFixed(1) ?? '0.0'} L ({fuelPercent}%)
          </span>
        </div>

        <div
          role="progressbar"
          aria-valuenow={fuelPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Vehicle fuel tank level"
          class="bg-sunk h-2.5 w-full overflow-hidden rounded-[2px]"
        >
          <div
            class="h-full transition-all {fuelPercent < 20
              ? 'bg-danger'
              : fuelPercent < 50
                ? 'bg-warn'
                : 'bg-ok'}"
            style="width: {fuelPercent}%"
          ></div>
        </div>
      </div>

      {#if refuel.already_full}
        <p data-testid="refuel-already-full" class="text-ok text-sm">Your tank is already full.</p>
      {:else}
        <dl
          data-testid="refuel-quote"
          class="border-rule-strong bg-panel grid grid-cols-2 gap-x-4 gap-y-2 border-l-2 p-4 text-sm"
        >
          <dt class="text-fg-muted">Fuel needed</dt>
          <dd class="text-fg text-right font-mono tabular-nums">
            {refuel.litres_needed.toFixed(1)} L
          </dd>

          <dt class="text-fg-muted">On-call rate</dt>
          <dd class="text-fg text-right font-mono tabular-nums">
            {refuel.billed_rate !== null ? `$${refuel.billed_rate}/L` : '—'}
          </dd>

          <dt class="text-fg-muted">Call-out fee</dt>
          <dd class="text-fg text-right font-mono tabular-nums">
            ${formatAmount(refuel.call_out)}
          </dd>

          <dt class="text-fg font-semibold">Estimated total</dt>
          <dd
            data-testid="refuel-estimated-fee"
            class="text-accent text-right font-mono font-semibold tabular-nums"
          >
            ${formatAmount(refuel.estimated_fee)}
          </dd>

          <dt class="text-fg-muted">Bank balance</dt>
          <dd
            data-testid="refuel-bank-balance"
            class="text-right font-mono tabular-nums {refuel.can_afford
              ? 'text-fg'
              : 'text-danger'}"
          >
            ${formatAmount(refuel.bank_balance)}
          </dd>
        </dl>

        {#if !refuel.can_afford}
          <p role="alert" data-testid="refuel-insufficient" class="state-error">
            Insufficient bank balance for this refuel.
          </p>
        {/if}
      {/if}
    {/if}

    {#if refuelError}
      <p role="alert" data-testid="refuel-error" class="state-error">
        {assistanceErrorMessage(refuelError)}
      </p>
    {/if}

    {#if refuelSuccess}
      <p
        role="status"
        data-testid="refuel-success"
        class="border-ok bg-ok-soft text-ok border-l-2 px-4 py-3 text-sm"
      >
        On-call truck dispatched: {refuelSuccess.litres.toFixed(1)} L ({refuelSuccess.fuel_label}),
        ~{refuelSuccess.estimated_seconds}s · Fee charged: ${formatAmount(refuelSuccess.fee)}.
      </p>
    {/if}

    <form method="post" action="?/dispatchRefuel" use:enhance={onDispatchSubmit}>
      <input type="hidden" name="attempt_id" value={effectiveAttemptId} />
      <button
        type="submit"
        data-testid="refuel-dispatch-submit"
        disabled={!canDispatch}
        aria-busy={submitting}
        class="btn-primary"
      >
        {submitting ? 'Dispatching…' : 'Dispatch Refuel Truck'}
      </button>
    </form>
  </div>
</Card>
