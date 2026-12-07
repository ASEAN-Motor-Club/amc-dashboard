<script lang="ts">
  import { enhance } from '$app/forms';
  import type { SubmitFunction } from '@sveltejs/kit';
  import Card from '$lib/components/ui/Card.svelte';
  import RateSlider from '$lib/components/ui/RateSlider.svelte';
  import { moneyErrorMessage } from './money-helpers';

  export interface RatesFormState {
    rateAction?: 'saving' | 'repayment';
    rateSuccess?: boolean;
    ratePercent?: number;
    rateError?: string;
  }

  let {
    savingRate,
    repaymentRate = 0,
    form = null,
  }: {
    savingRate: number;
    repaymentRate?: number;
    form?: RatesFormState | null;
  } = $props();

  function toPercent(fraction: number): number {
    return Math.min(100, Math.max(0, Math.round((fraction || 0) * 100)));
  }

  let savingPercent = $derived(toPercent(savingRate));
  let repaymentPercent = $derived(toPercent(repaymentRate));
  let savingBusy = $state(false);
  let repaymentBusy = $state(false);

  const makeRateSubmit = (kind: 'saving' | 'repayment'): SubmitFunction => {
    return ({ cancel }) => {
      if (kind === 'saving') {
        if (savingBusy) {
          cancel();
          return;
        }
        savingBusy = true;
      } else {
        if (repaymentBusy) {
          cancel();
          return;
        }
        repaymentBusy = true;
      }
      return async ({ update }) => {
        try {
          await update({ reset: false });
        } finally {
          if (kind === 'saving') {
            savingBusy = false;
          } else {
            repaymentBusy = false;
          }
        }
      };
    };
  };
</script>

<Card testid="rates-card" label="Auto-Save and Loan Repayment Rates">
  <div class="flex flex-wrap items-center justify-between gap-2">
    <div>
      <h2 class="card-title mb-0">Auto-Save &amp; Loan Repayment Rates</h2>
      <p class="text-fg-muted mt-0.5 text-xs">
        Offline-safe: changes save immediately and apply automatically to future earnings.
      </p>
    </div>
  </div>

  <div class="mt-4 grid gap-6 md:grid-cols-2">
    <form
      method="post"
      action="?/setSavingRate"
      data-testid="saving-rate-form"
      class="bg-panel space-y-3 p-4"
      use:enhance={makeRateSubmit('saving')}
    >
      <input type="hidden" name="rate_percent" value={savingPercent} />
      <RateSlider
        id="saving-rate"
        label="Auto-save rate"
        bind:value={savingPercent}
        disabled={savingBusy}
      />
      <p class="text-fg-muted text-xs">
        Percentage of earnings automatically deposited into your checking account.
      </p>

      {#if form?.rateAction === 'saving' && form.rateSuccess}
        <p
          data-testid="saving-rate-status"
          role="status"
          class="border-ok bg-ok-soft text-ok border-l-2 px-3 py-1.5 text-xs"
        >
          Auto-save rate updated to {form.ratePercent}%.
        </p>
      {:else if form?.rateAction === 'saving' && form.rateError}
        <p data-testid="rate-error" role="alert" class="state-error py-1.5 text-xs">
          {moneyErrorMessage(form.rateError)}
        </p>
      {/if}

      <button
        type="submit"
        data-testid="save-saving-rate"
        disabled={savingBusy}
        aria-busy={savingBusy}
        class="btn-primary"
      >
        {savingBusy ? 'Saving…' : 'Save auto-save rate'}
      </button>
    </form>

    <form
      method="post"
      action="?/setRepaymentRate"
      data-testid="repayment-rate-form"
      class="bg-panel space-y-3 p-4"
      use:enhance={makeRateSubmit('repayment')}
    >
      <input type="hidden" name="rate_percent" value={repaymentPercent} />
      <RateSlider
        id="repayment-rate"
        label="Loan repayment rate"
        bind:value={repaymentPercent}
        disabled={repaymentBusy}
      />
      <p class="text-fg-muted text-xs">
        Minimum percentage of earnings directed toward active loan repayment (if higher than the
        automatic curve).
      </p>

      {#if form?.rateAction === 'repayment' && form.rateSuccess}
        <p
          data-testid="repayment-rate-status"
          role="status"
          class="border-ok bg-ok-soft text-ok border-l-2 px-3 py-1.5 text-xs"
        >
          Loan repayment rate updated to {form.ratePercent}%.
        </p>
      {:else if form?.rateAction === 'repayment' && form.rateError}
        <p data-testid="rate-error" role="alert" class="state-error py-1.5 text-xs">
          {moneyErrorMessage(form.rateError)}
        </p>
      {/if}

      <button
        type="submit"
        data-testid="save-repayment-rate"
        disabled={repaymentBusy}
        aria-busy={repaymentBusy}
        class="btn-primary"
      >
        {repaymentBusy ? 'Saving…' : 'Save repayment rate'}
      </button>
    </form>
  </div>
</Card>
