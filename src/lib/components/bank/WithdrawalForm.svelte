<script lang="ts">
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
    success?: boolean;
    withdrawal?: {
      amount: number;
      balance_after: number;
      journal_id: number;
      status: string;
    };
  }

  let { balance, form = null }: { balance: number; form?: WithdrawalFormState | null } = $props();

  // The action echoes the submitted amount on failures so a native POST keeps
  // the player's input (and the confirmation field) intact.
  // svelte-ignore state_referenced_locally
  let amount = $state(typeof form?.amount === 'string' ? form.amount : '');

  const errorCode = $derived(form?.error ? (form.error as WithdrawalErrorCode) : null);
  const showConfirmation = $derived(
    needsConfirmation(parseWithdrawalAmount(amount)) || errorCode === 'confirmation_required',
  );
</script>

<section aria-label="Withdraw funds" class="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
  <h2 class="text-lg font-semibold">Withdraw</h2>
  <p data-testid="withdraw-balance" class="mt-1 text-sm text-slate-400">
    Available balance: <span class="text-slate-200 tabular-nums">{formatAmount(balance)}</span>
  </p>

  <!-- A fresh Idempotency-Key is generated server-side for every submission. -->
  <form action="?/withdraw" method="post" data-testid="withdraw-form" class="mt-4 space-y-4">
    <div>
      <label for="withdraw-amount" class="block text-sm text-slate-300">Amount</label>
      <input
        id="withdraw-amount"
        data-testid="withdraw-amount"
        name="amount"
        type="text"
        inputmode="decimal"
        autocomplete="off"
        bind:value={amount}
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
          class="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
        />
      </div>
    {/if}

    {#if errorCode}
      <p
        data-testid="withdraw-error"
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
      class="rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-500"
    >
      Withdraw
    </button>
  </form>
</section>
