<script lang="ts">
  import { enhance } from '$app/forms';
  import type { SubmitFunction } from '@sveltejs/kit';
  import { formatAmount } from '$lib/format';
  import {
    needsConfirmation,
    parseWithdrawalAmount,
    withdrawalMessage,
    type WithdrawalErrorCode,
  } from '$lib/withdrawal';

  interface WithdrawalFormState {
    error?: string;
    amount?: string;
    confirmation_code?: string;
    entered_confirmation_code?: string;
    attempt_id?: string;
    success?: boolean;
    withdrawal?: {
      amount: number;
      balance_after: number;
      journal_id: number;
      status: string;
    };
  }

  let {
    attemptId,
    balance,
    form = null,
  }: {
    attemptId: string;
    balance: number;
    form?: WithdrawalFormState | null;
  } = $props();

  // The action echoes the submitted amount, entered code and attempt id on
  // failures so a native POST keeps all input and a confirmation retry resumes
  // the same backend attempt. A client rotation wins over the echoed id.
  // svelte-ignore state_referenced_locally
  let amount = $state(typeof form?.amount === 'string' ? form.amount : '');
  // svelte-ignore state_referenced_locally
  let confirmationCode = $state(
    typeof form?.entered_confirmation_code === 'string' ? form.entered_confirmation_code : '',
  );
  // svelte-ignore state_referenced_locally
  let attemptAmount = $state(amount);
  let rotatedAttemptId = $state<string | null>(null);
  const effectiveAttemptId = $derived(rotatedAttemptId ?? form?.attempt_id ?? attemptId);
  let submitting = $state(false);
  let showClientError = $state(false);

  // A fresh action result carries back exactly what the player submitted.
  $effect(() => {
    if (typeof form?.entered_confirmation_code === 'string') {
      confirmationCode = form.entered_confirmation_code;
    }
  });

  const errorCode = $derived(form?.error ? (form.error as WithdrawalErrorCode) : null);
  const parsedAmount = $derived(parseWithdrawalAmount(amount));
  const showConfirmation = $derived(
    needsConfirmation(parsedAmount) || errorCode === 'confirmation_required',
  );
  const clientProblem = $derived(
    parsedAmount === null
      ? withdrawalMessage('invalid_amount')
      : parsedAmount > balance
        ? 'Your balance is too low for that withdrawal.'
        : null,
  );

  function onAmountInput(event: Event) {
    const value = (event.currentTarget as HTMLInputElement).value;
    if (value === attemptAmount) return;
    attemptAmount = value;
    // A changed amount is a new attempt: the previous id must not be reused.
    rotatedAttemptId = crypto.randomUUID();
  }

  const onSubmit: SubmitFunction = ({ cancel }) => {
    if (submitting) {
      cancel();
      return;
    }
    // Local validation runs before any money-moving request is sent.
    if (clientProblem !== null) {
      showClientError = true;
      cancel();
      return;
    }
    showClientError = false;
    submitting = true;
    return async ({ result, update }) => {
      try {
        // A terminal success ends the attempt; a confirmation failure keeps it.
        if (result.type === 'success') rotatedAttemptId = crypto.randomUUID();
        // reset:false keeps the amount visible; update invalidates all data on
        // success so the balance and ledger refresh. No optimistic success.
        await update({ reset: false });
      } finally {
        submitting = false;
      }
    };
  };
</script>

<section aria-label="Withdraw funds" class="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
  <h2 class="text-lg font-semibold">Withdraw</h2>
  <p data-testid="withdraw-balance" class="mt-1 text-sm text-slate-400">
    Available balance: <span class="text-slate-200 tabular-nums">{formatAmount(balance)}</span>
  </p>

  <!-- One attempt id per form attempt; the action uses it verbatim as the Idempotency-Key. -->
  <form
    action="?/withdraw"
    method="post"
    data-testid="withdraw-form"
    class="mt-4 space-y-4"
    novalidate
    use:enhance={onSubmit}
  >
    <input
      type="hidden"
      name="attempt_id"
      data-testid="withdraw-attempt-id"
      value={effectiveAttemptId}
    />
    <div>
      <label for="withdraw-amount" class="block text-sm text-slate-300">Amount</label>
      <input
        id="withdraw-amount"
        data-testid="withdraw-amount"
        name="amount"
        type="text"
        inputmode="numeric"
        pattern="[0-9]+"
        autocomplete="off"
        bind:value={amount}
        oninput={onAmountInput}
        disabled={submitting}
        required
        class="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 tabular-nums"
      />
    </div>

    {#if showConfirmation}
      <div>
        <label for="withdraw-confirmation" class="block text-sm text-slate-300">
          Confirmation code
        </label>
        {#if form?.confirmation_code}
          <p
            data-testid="withdraw-confirmation-code"
            class="mt-1 text-sm text-amber-200 tabular-nums"
          >
            Your confirmation code: <span class="font-semibold">{form.confirmation_code}</span>
          </p>
        {/if}
        <input
          id="withdraw-confirmation"
          data-testid="withdraw-confirmation"
          name="confirmation_code"
          type="text"
          inputmode="text"
          autocomplete="one-time-code"
          bind:value={confirmationCode}
          disabled={submitting}
          class="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
        />
      </div>
    {/if}

    {#if showClientError && clientProblem}
      <p
        data-testid="withdraw-error"
        data-source="client"
        role="alert"
        class="rounded-md border border-rose-900 bg-rose-950/40 px-3 py-2 text-sm text-rose-200"
      >
        {clientProblem}
      </p>
    {:else if errorCode}
      <p
        data-testid="withdraw-error"
        data-source="server"
        role="alert"
        class="rounded-md border border-rose-900 bg-rose-950/40 px-3 py-2 text-sm text-rose-200"
      >
        {withdrawalMessage(errorCode)}
      </p>
    {/if}

    {#if form?.success && form.withdrawal}
      <p
        data-testid="withdraw-success"
        role="status"
        class="rounded-md border border-emerald-900 bg-emerald-950/40 px-3 py-2 text-sm text-emerald-200"
      >
        Withdrawal of {formatAmount(form.withdrawal.amount)} completed. New balance:
        <span class="tabular-nums">{formatAmount(form.withdrawal.balance_after)}</span>. Journal id:
        <span class="tabular-nums">{form.withdrawal.journal_id}</span>.
      </p>
    {/if}

    <button
      type="submit"
      data-testid="withdraw-submit"
      disabled={submitting}
      aria-busy={submitting}
      class="rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
    >
      Withdraw
    </button>
  </form>
</section>
