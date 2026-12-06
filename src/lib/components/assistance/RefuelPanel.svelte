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
      <p data-testid="refuel-offline" class="text-sm text-slate-400">
        Your character is offline. Enter a vehicle in-game to inspect fuel and request refuelling.
      </p>
    {:else if !refuel.in_vehicle}
      <p data-testid="refuel-no-vehicle" class="text-sm text-slate-400">
        No active vehicle detected. Get inside a vehicle in-game for a live fuel quote.
      </p>
    {:else}
      <div class="space-y-2">
        <div class="flex flex-wrap items-center justify-between gap-2 text-sm">
          <div class="flex items-center gap-2">
            <span class="text-slate-300">Tank level</span>
            {#if refuel.fuel_label}
              <StatusBadge testid="refuel-fuel-label" tone="info" label={refuel.fuel_label} />
            {/if}
          </div>
          <span data-testid="refuel-tank-readout" class="font-medium text-slate-100 tabular-nums">
            {refuel.fuel_now?.toFixed(1) ?? '0.0'} / {refuel.capacity?.toFixed(1) ?? '0.0'} L ({fuelPercent}%)
          </span>
        </div>

        <div
          role="progressbar"
          aria-valuenow={fuelPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Vehicle fuel tank level"
          class="h-2.5 w-full overflow-hidden rounded-full bg-slate-800"
        >
          <div
            class="h-full rounded-full transition-all {fuelPercent < 20
              ? 'bg-rose-500'
              : fuelPercent < 50
                ? 'bg-amber-400'
                : 'bg-emerald-400'}"
            style="width: {fuelPercent}%"
          ></div>
        </div>
      </div>

      {#if refuel.already_full}
        <p data-testid="refuel-already-full" class="text-sm text-emerald-300">
          Your tank is already full.
        </p>
      {:else}
        <dl
          data-testid="refuel-quote"
          class="grid grid-cols-2 gap-x-4 gap-y-2 rounded-lg border border-slate-800 bg-slate-950/60 p-3.5 text-sm"
        >
          <dt class="text-slate-400">Fuel needed</dt>
          <dd class="text-right text-slate-200 tabular-nums">
            {refuel.litres_needed.toFixed(1)} L
          </dd>

          <dt class="text-slate-400">On-call rate</dt>
          <dd class="text-right text-slate-200 tabular-nums">
            {refuel.billed_rate !== null ? `$${refuel.billed_rate}/L` : '—'}
          </dd>

          <dt class="text-slate-400">Call-out fee</dt>
          <dd class="text-right text-slate-200 tabular-nums">${formatAmount(refuel.call_out)}</dd>

          <dt class="font-semibold text-slate-200">Estimated total</dt>
          <dd
            data-testid="refuel-estimated-fee"
            class="text-right font-semibold text-sky-300 tabular-nums"
          >
            ${formatAmount(refuel.estimated_fee)}
          </dd>

          <dt class="text-slate-400">Bank balance</dt>
          <dd
            data-testid="refuel-bank-balance"
            class="text-right tabular-nums {refuel.can_afford ? 'text-slate-200' : 'text-rose-300'}"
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
        class="rounded-md border border-emerald-900 bg-emerald-950/40 px-3 py-2 text-sm text-emerald-200"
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
        class="rounded-md bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitting ? 'Dispatching…' : 'Dispatch Refuel Truck'}
      </button>
    </form>
  </div>
</Card>
