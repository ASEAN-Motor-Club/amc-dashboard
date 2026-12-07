<script lang="ts">
  import { enhance } from '$app/forms';
  import type { SubmitFunction } from '@sveltejs/kit';
  import type { PresenceResponse } from '$lib/api/types/presence';
  import { formatAmount } from '$lib/format';
  import {
    needsTypedAmountConfirm,
    parseWithdrawalAmount,
    shouldPreserveAttemptId,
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
    presence = null,
    form = null,
  }: {
    attemptId: string;
    balance: number;
    presence?: PresenceResponse | null;
    form?: WithdrawalFormState | null;
  } = $props();

  // The action echoes the submitted amount, entered code and attempt id on
  // resumable challenges so a confirmation retry resumes the same backend
  // attempt. A client rotation wins over the echoed id.
  // svelte-ignore state_referenced_locally
  let amount = $state(typeof form?.amount === 'string' ? form.amount : '');
  // svelte-ignore state_referenced_locally
  let confirmationCode = $state(
    typeof form?.entered_confirmation_code === 'string' ? form.entered_confirmation_code : '',
  );
  // svelte-ignore state_referenced_locally
  let attemptAmount = $state(amount);
  let confirmAmount = $state('');
  let reviewing = $state(false);
  let rotatedAttemptId = $state<string | null>(null);
  const effectiveAttemptId = $derived(rotatedAttemptId ?? form?.attempt_id ?? attemptId);
  let submitting = $state(false);
  let showClientError = $state(false);
  let showConfirmAmountError = $state(false);

  // A fresh action result carries back exactly what the player submitted.
  $effect(() => {
    if (typeof form?.entered_confirmation_code === 'string') {
      confirmationCode = form.entered_confirmation_code;
    }
  });

  const errorCode = $derived(form?.error ? (form.error as WithdrawalErrorCode) : null);
  const parsedAmount = $derived(parseWithdrawalAmount(amount));
  // Only show the server confirmation-code field once the server has issued a
  // code — never render an empty code box that forces a failing first submit.
  const hasIssuedCode = $derived(
    errorCode === 'confirmation_required' || Boolean(form?.confirmation_code),
  );
  const challengeRejected = $derived(
    errorCode === 'confirmation_required' && Boolean(form?.entered_confirmation_code?.trim()),
  );
  const requiresTypedConfirm = $derived(needsTypedAmountConfirm(parsedAmount));
  const typedConfirmMatches = $derived(
    !requiresTypedConfirm ||
      (parsedAmount !== null && parseWithdrawalAmount(confirmAmount) === parsedAmount),
  );
  const balanceAfterPreview = $derived(
    parsedAmount !== null && parsedAmount <= balance ? balance - parsedAmount : null,
  );
  const clientProblem = $derived(
    parsedAmount === null
      ? withdrawalMessage('invalid_amount')
      : parsedAmount > balance
        ? 'Your balance is too low for that withdrawal.'
        : null,
  );
  const showsClientError = $derived(showClientError && clientProblem !== null);
  const showsServerError = $derived(
    Boolean(errorCode && (errorCode !== 'confirmation_required' || challengeRejected)),
  );
  const showsWithdrawError = $derived(showsClientError || showsServerError);
  const hasAmountError = $derived(
    showsClientError || errorCode === 'invalid_amount' || errorCode === 'insufficient',
  );
  const amountDescribedBy = $derived(
    ['withdraw-cap-note', showsWithdrawError ? 'withdraw-error' : null].filter(Boolean).join(' '),
  );
  const hasConfirmAmountError = $derived(showConfirmAmountError && !typedConfirmMatches);
  const confirmationDescribedBy = $derived(
    [
      form?.confirmation_code ? 'withdraw-confirmation-code' : null,
      challengeRejected ? 'withdraw-error' : null,
    ]
      .filter(Boolean)
      .join(' ') || undefined,
  );

  function onAmountInput(event: Event) {
    const value = (event.currentTarget as HTMLInputElement).value;
    if (value === attemptAmount) return;
    attemptAmount = value;
    reviewing = false;
    confirmAmount = '';
    confirmationCode = '';
    showConfirmAmountError = false;
    // A changed amount is a new attempt: the previous id must not be reused.
    rotatedAttemptId = crypto.randomUUID();
  }

  function cancelReview() {
    reviewing = false;
    confirmAmount = '';
    showConfirmAmountError = false;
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

    // Require an explicit review/confirm step before sending the first POST.
    if (!hasIssuedCode && !reviewing) {
      reviewing = true;
      confirmAmount = '';
      showConfirmAmountError = false;
      cancel();
      return;
    }

    // Withdrawals >= 100,000 require re-typing the exact amount before submit.
    if (!hasIssuedCode && requiresTypedConfirm && !typedConfirmMatches) {
      showConfirmAmountError = true;
      cancel();
      return;
    }
    showConfirmAmountError = false;
    submitting = true;
    return async ({ result, update }) => {
      try {
        if (result.type === 'success') {
          rotatedAttemptId = crypto.randomUUID();
          reviewing = false;
          confirmAmount = '';
          confirmationCode = '';
        } else if (result.type === 'failure') {
          const failError = (result.data as { error?: string } | undefined)?.error;
          if (!shouldPreserveAttemptId(failError)) {
            // Terminal failures rotate the key so retries do not replay stale errors.
            rotatedAttemptId = crypto.randomUUID();
            reviewing = false;
            confirmAmount = '';
          }
        }
        // reset:false keeps the amount visible; update invalidates all data on
        // success so the balance and ledger refresh. No optimistic success.
        await update({ reset: false });
      } finally {
        submitting = false;
      }
    };
  };
</script>

<section aria-label="Withdraw funds" class="bg-panel p-5">
  <div class="flex flex-wrap items-center justify-between gap-2">
    <h2 class="font-display text-fg text-lg font-semibold">Withdraw</h2>
    {#if presence && presence.online !== null}
      <span
        data-testid="withdraw-presence"
        class="inline-flex items-center rounded-[2px] border-l-2 px-2 py-0.5 text-xs font-medium {presence.online
          ? 'border-l-ok bg-ok-soft text-ok'
          : 'border-l-warn bg-warn-soft text-warn'}"
      >
        {presence.online ? 'In-game: Online' : 'In-game: Offline'}
      </span>
    {/if}
  </div>
  <p data-testid="withdraw-balance" class="text-fg-muted mt-1 text-sm">
    Available balance: <span class="text-fg font-mono tabular-nums">{formatAmount(balance)}</span>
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
      <label for="withdraw-amount" class="text-fg-secondary block text-sm">Amount</label>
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
        aria-invalid={hasAmountError ? 'true' : undefined}
        aria-describedby={amountDescribedBy}
        class="input-field mt-1 w-full font-mono text-sm tabular-nums"
      />
      <p id="withdraw-cap-note" data-testid="withdraw-cap-note" class="text-fg-muted mt-1 text-xs">
        $5,000,000 daily withdrawal cap. Character must be online in-game.
      </p>
    </div>

    {#if reviewing && !hasIssuedCode && parsedAmount !== null && balanceAfterPreview !== null}
      <div
        data-testid="withdraw-review"
        class="border-accent bg-sunk space-y-3 border-l-2 p-4 text-sm"
      >
        <p class="text-fg font-medium">Confirm withdrawal</p>
        <dl class="text-fg-secondary grid grid-cols-2 gap-2">
          <dt class="text-fg-muted">Amount</dt>
          <dd
            data-testid="withdraw-review-amount"
            class="text-fg text-right font-mono font-semibold tabular-nums"
          >
            {formatAmount(parsedAmount)}
          </dd>
          <dt class="text-fg-muted">Balance after</dt>
          <dd data-testid="withdraw-review-balance-after" class="text-right font-mono tabular-nums">
            {formatAmount(balanceAfterPreview)}
          </dd>
        </dl>
        {#if requiresTypedConfirm}
          <div>
            <label for="withdraw-confirm-amount" class="text-fg-secondary block text-sm">
              Re-type <span class="font-mono font-semibold tabular-nums">
                {formatAmount(parsedAmount)}
              </span> to confirm
            </label>
            <input
              id="withdraw-confirm-amount"
              data-testid="withdraw-confirm-amount"
              type="text"
              inputmode="numeric"
              autocomplete="off"
              bind:value={confirmAmount}
              disabled={submitting}
              aria-invalid={hasConfirmAmountError ? 'true' : undefined}
              aria-describedby={hasConfirmAmountError ? 'withdraw-confirm-amount-error' : undefined}
              class="input-field mt-1 w-full font-mono text-sm tabular-nums"
            />
            {#if showConfirmAmountError && !typedConfirmMatches}
              <p
                id="withdraw-confirm-amount-error"
                data-testid="withdraw-confirm-amount-error"
                role="alert"
                class="text-danger mt-1 text-xs"
              >
                Re-typed amount must match {formatAmount(parsedAmount)}.
              </p>
            {/if}
          </div>
        {/if}
        <div class="flex flex-wrap gap-2">
          <button
            type="submit"
            data-testid="withdraw-confirm"
            disabled={submitting || !typedConfirmMatches}
            aria-busy={submitting}
            class="btn-primary"
          >
            Confirm withdrawal
          </button>
          <button
            type="button"
            data-testid="withdraw-cancel"
            onclick={cancelReview}
            disabled={submitting}
            class="btn-secondary"
          >
            Cancel
          </button>
        </div>
      </div>
    {/if}

    {#if hasIssuedCode}
      <div
        data-testid="withdraw-challenge"
        class="border-warn bg-warn-soft space-y-3 border-l-2 p-4"
      >
        {#if !challengeRejected}
          <p role="status" class="text-warn text-sm">
            {withdrawalMessage('confirmation_required')}
          </p>
        {/if}
        {#if form?.confirmation_code}
          <p
            id="withdraw-confirmation-code"
            data-testid="withdraw-confirmation-code"
            class="text-warn text-sm tabular-nums"
          >
            Your confirmation code:
            <span class="font-mono font-semibold">{form.confirmation_code}</span>
          </p>
        {/if}
        <div>
          <label for="withdraw-confirmation" class="text-fg-secondary block text-sm">
            Confirmation code
          </label>
          <input
            id="withdraw-confirmation"
            data-testid="withdraw-confirmation"
            name="confirmation_code"
            type="text"
            inputmode="text"
            autocomplete="one-time-code"
            bind:value={confirmationCode}
            disabled={submitting}
            aria-invalid={challengeRejected ? 'true' : undefined}
            aria-describedby={confirmationDescribedBy}
            class="input-field mt-1 w-full font-mono text-sm"
          />
        </div>
      </div>
    {/if}

    {#if showsClientError && clientProblem}
      <p
        id="withdraw-error"
        data-testid="withdraw-error"
        data-source="client"
        role="alert"
        class="state-error"
      >
        {clientProblem}
      </p>
    {:else if showsServerError && errorCode}
      <p
        id="withdraw-error"
        data-testid="withdraw-error"
        data-source="server"
        role="alert"
        class="state-error"
      >
        {withdrawalMessage(errorCode)}
      </p>
    {/if}

    {#if form?.success && form.withdrawal}
      <p
        data-testid="withdraw-success"
        role="status"
        class="border-ok bg-ok-soft text-ok border-l-2 px-3 py-2 text-sm"
      >
        Withdrawal of {formatAmount(form.withdrawal.amount)} completed. New balance:
        <span class="font-mono tabular-nums">{formatAmount(form.withdrawal.balance_after)}</span>.
        Journal id:
        <span class="font-mono tabular-nums">{form.withdrawal.journal_id}</span>.
      </p>
    {/if}

    {#if !reviewing || hasIssuedCode}
      <button
        type="submit"
        data-testid="withdraw-submit"
        disabled={submitting}
        aria-busy={submitting}
        class="btn-primary"
      >
        {hasIssuedCode ? 'Confirm withdrawal' : 'Withdraw'}
      </button>
    {/if}
  </form>
</section>
