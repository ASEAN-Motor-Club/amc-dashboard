<script lang="ts">
  import { enhance } from '$app/forms';
  import type { SubmitFunction } from '@sveltejs/kit';
  import type {
    BankPreviewResponse,
    MoneyActionKind,
    MoneyActionResponse,
    VoucherRedeemResponse,
  } from '$lib/api/types/money';
  import type { PresenceResponse } from '$lib/api/types/presence';
  import Card from '$lib/components/ui/Card.svelte';
  import ConfirmModal from '$lib/components/ui/ConfirmModal.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import Tabs, { type TabItem } from '$lib/components/ui/Tabs.svelte';
  import { formatAmount } from '$lib/format';
  import type { BankResponse } from '$lib/types';
  import { moneyErrorMessage, parsePositiveMoneyAmount } from './money-helpers';
  import WithdrawalForm from './WithdrawalForm.svelte';

  export interface MoneyDeskFormState {
    // Withdraw state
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
    // Preview state
    previewAction?: MoneyActionKind;
    previewAmount?: string;
    preview?: BankPreviewResponse;
    previewError?: string;
    // Loan / Donate / Burn execution state
    moneyAction?: MoneyActionKind;
    moneySuccess?: boolean;
    moneyResult?: MoneyActionResponse;
    moneyError?: string;
    moneyAttemptId?: string;
    // Voucher state
    voucherSuccess?: boolean;
    voucherResult?: VoucherRedeemResponse;
    voucherError?: string;
    voucherCode?: string;
  }

  const MONEY_TABS: readonly TabItem[] = [
    { id: 'withdraw', label: 'Withdraw' },
    { id: 'loan', label: 'Loan' },
    { id: 'donate', label: 'Donate' },
    { id: 'voucher', label: 'Redeem Voucher' },
    { id: 'burn', label: 'Burn' },
  ];

  let {
    bank,
    attemptId,
    presence = null,
    form = null,
  }: {
    bank: BankResponse;
    attemptId: string;
    presence?: PresenceResponse | null;
    form?: MoneyDeskFormState | null;
  } = $props();

  function initialTabFromForm(state: MoneyDeskFormState | null): string {
    if (state?.previewAction) return state.previewAction;
    if (state?.moneyAction) return state.moneyAction;
    if (state?.voucherSuccess || state?.voucherError) return 'voucher';
    return 'withdraw';
  }

  // svelte-ignore state_referenced_locally
  let activeTab = $state(initialTabFromForm(form));
  // svelte-ignore state_referenced_locally
  let loanAmount = $state(form?.previewAction === 'loan' ? (form.previewAmount ?? '') : '');
  // svelte-ignore state_referenced_locally
  let donateAmount = $state(form?.previewAction === 'donate' ? (form.previewAmount ?? '') : '');
  // svelte-ignore state_referenced_locally
  let burnAmount = $state(form?.previewAction === 'burn' ? (form.previewAmount ?? '') : '');
  // svelte-ignore state_referenced_locally
  let voucherCode = $state(form?.voucherCode ?? '');

  // svelte-ignore state_referenced_locally
  let activePreview = $state<BankPreviewResponse | null>(form?.preview ?? null);
  // svelte-ignore state_referenced_locally
  let modalOpen = $state(Boolean(form?.preview));
  // svelte-ignore state_referenced_locally
  let moneyAttemptId = $state(form?.moneyAttemptId ?? attemptId);

  let previewBusy = $state(false);
  let confirmBusy = $state(false);
  let voucherBusy = $state(false);
  let clientAmountError = $state<Partial<Record<MoneyActionKind, string>>>({});
  let confirmFormEl = $state<HTMLFormElement | undefined>(undefined);

  $effect(() => {
    if (form?.preview) {
      activePreview = form.preview;
      modalOpen = true;
      if (form.previewAction) activeTab = form.previewAction;
    } else if (form?.moneyAction) {
      activeTab = form.moneyAction;
      if (form.moneySuccess) {
        activePreview = null;
        modalOpen = false;
      }
    } else if (form?.voucherSuccess || form?.voucherError) {
      activeTab = 'voucher';
    }
    if (form?.moneyAttemptId) {
      moneyAttemptId = form.moneyAttemptId;
    }
  });

  const loanHeadroom = $derived(Math.max(0, bank.max_loan - bank.loan_balance));

  function getActionAmount(kind: MoneyActionKind): string {
    if (kind === 'loan') return loanAmount;
    if (kind === 'donate') return donateAmount;
    return burnAmount;
  }

  function setActionAmount(kind: MoneyActionKind, value: string): void {
    clientAmountError = { ...clientAmountError, [kind]: undefined };
    if (kind === 'loan') loanAmount = value;
    else if (kind === 'donate') donateAmount = value;
    else burnAmount = value;
  }

  function handleTabChange(id: string): void {
    activeTab = id;
    activePreview = null;
    modalOpen = false;
  }

  function makePreviewSubmit(kind: MoneyActionKind): SubmitFunction {
    return ({ cancel }) => {
      if (previewBusy) {
        cancel();
        return;
      }
      const parsed = parsePositiveMoneyAmount(getActionAmount(kind));
      if (parsed === null) {
        clientAmountError = {
          ...clientAmountError,
          [kind]: moneyErrorMessage('invalid_amount'),
        };
        cancel();
        return;
      }
      clientAmountError = { ...clientAmountError, [kind]: undefined };
      previewBusy = true;
      moneyAttemptId = crypto.randomUUID();

      return async ({ result, update }) => {
        try {
          if (result.type === 'success') {
            const data = result.data as MoneyDeskFormState | undefined;
            if (data?.preview) {
              activePreview = data.preview;
              modalOpen = true;
            }
          }
          await update({ reset: false });
        } finally {
          previewBusy = false;
        }
      };
    };
  }

  const onConfirmSubmit: SubmitFunction = ({ cancel }) => {
    if (confirmBusy) {
      cancel();
      return;
    }
    confirmBusy = true;
    return async ({ result, update }) => {
      try {
        if (result.type === 'success') {
          activePreview = null;
          modalOpen = false;
          moneyAttemptId = crypto.randomUUID();
        } else if (result.type === 'failure') {
          activePreview = null;
          modalOpen = false;
          moneyAttemptId = crypto.randomUUID();
        }
        await update({ reset: false });
      } finally {
        confirmBusy = false;
      }
    };
  };

  const onVoucherSubmit: SubmitFunction = ({ cancel }) => {
    if (voucherBusy) {
      cancel();
      return;
    }
    voucherBusy = true;
    return async ({ result, update }) => {
      try {
        if (result.type === 'success') {
          voucherCode = '';
        }
        await update({ reset: false });
      } finally {
        voucherBusy = false;
      }
    };
  };

  function closeModal(): void {
    modalOpen = false;
    activePreview = null;
    moneyAttemptId = crypto.randomUUID();
  }

  function triggerConfirmSubmit(): void {
    confirmFormEl?.requestSubmit();
  }

  function previewModalTitle(kind: MoneyActionKind): string {
    switch (kind) {
      case 'loan':
        return 'Confirm Loan Origination';
      case 'donate':
        return 'Confirm Treasury Donation';
      case 'burn':
        return 'Confirm Permanent Burn';
    }
  }

  function previewConfirmLabel(kind: MoneyActionKind): string {
    switch (kind) {
      case 'loan':
        return 'Take Loan';
      case 'donate':
        return 'Donate Funds';
      case 'burn':
        return 'Burn Funds';
    }
  }
</script>

<Card testid="money-desk" label="Money Desk">
  <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
    <div>
      <h2 class="card-title">Money Desk</h2>
      <p class="mt-0.5 text-xs text-slate-400">
        Withdrawals, loans, treasury donations, vouchers, and burns.
      </p>
    </div>
    {#if presence && presence.online !== null}
      <StatusBadge
        tone={presence.online ? 'ok' : 'warn'}
        label={presence.online ? 'In-game: Online' : 'In-game: Offline'}
        testid="money-desk-presence"
      />
    {/if}
  </div>

  <Tabs tabs={MONEY_TABS} bind:activeTab label="Money desk actions" onChange={handleTabChange} />

  <div role="tabpanel" aria-labelledby={`tab-${activeTab}`} class="mt-5">
    {#if activeTab === 'withdraw'}
      <WithdrawalForm balance={bank.balance} {attemptId} {presence} {form} />
    {:else if activeTab === 'loan' || activeTab === 'donate' || activeTab === 'burn'}
      {@const kind = activeTab as MoneyActionKind}
      <div class="space-y-4 rounded-xl border border-slate-800 bg-slate-900/60 p-5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="text-lg font-semibold capitalize">
            {kind === 'loan'
              ? 'Take a Loan'
              : kind === 'donate'
                ? 'Donate to Treasury'
                : 'Burn Funds'}
          </h3>
          <StatusBadge
            tone={kind === 'donate' ? 'ok' : 'warn'}
            label={kind === 'donate' ? 'Offline-safe' : 'Online required'}
          />
        </div>

        {#if kind === 'loan'}
          <div class="grid gap-2 text-sm text-slate-300 sm:grid-cols-3">
            <p>
              Available headroom:
              <span class="font-semibold text-slate-100 tabular-nums">
                {formatAmount(loanHeadroom)}
              </span>
            </p>
            <p>
              Credit:
              <span class="font-semibold text-slate-100 tabular-nums">
                {bank.credit_score} · {bank.credit_label}
              </span>
            </p>
            <p class="sm:text-right">
              <a href="/loans" class="text-sky-300 underline hover:text-sky-200">
                Credit bands &amp; NPL details
              </a>
            </p>
          </div>
          <p class="text-xs text-slate-400">
            Requires at least one completed in-game delivery. Loan funds are sent to your wallet;
            repayment is deducted automatically from future earnings.
          </p>
        {:else if kind === 'donate'}
          <p class="text-sm text-slate-400">
            Available balance:
            <span class="font-medium text-slate-200 tabular-nums">{formatAmount(bank.balance)}</span
            >. Donations transfer from your checking account to the ASEAN Treasury.
          </p>
        {:else}
          <p class="text-sm text-slate-400">
            Available balance reference:
            <span class="font-medium text-slate-200 tabular-nums">{formatAmount(bank.balance)}</span
            >. Burning removes cash permanently from your in-game wallet.
          </p>
        {/if}

        <form
          method="post"
          action="?/preview"
          data-testid={`${kind}-preview-form`}
          class="space-y-4"
          novalidate
          use:enhance={makePreviewSubmit(kind)}
        >
          <input type="hidden" name="action" value={kind} />
          <div>
            <label for={`${kind}-amount`} class="block text-sm text-slate-300">Amount</label>
            <input
              id={`${kind}-amount`}
              data-testid={`${kind}-amount`}
              name="amount"
              type="text"
              inputmode="numeric"
              pattern="[0-9]+"
              autocomplete="off"
              value={getActionAmount(kind)}
              oninput={(e) => setActionAmount(kind, (e.currentTarget as HTMLInputElement).value)}
              disabled={previewBusy || confirmBusy}
              required
              class="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 tabular-nums"
            />
          </div>

          {#if clientAmountError[kind]}
            <p
              data-testid={`${kind}-error`}
              role="alert"
              class="rounded-md border border-rose-900 bg-rose-950/40 px-3 py-2 text-sm text-rose-200"
            >
              {clientAmountError[kind]}
            </p>
          {:else if form?.previewAction === kind && form.previewError}
            <p
              data-testid={`${kind}-error`}
              role="alert"
              class="rounded-md border border-rose-900 bg-rose-950/40 px-3 py-2 text-sm text-rose-200"
            >
              {moneyErrorMessage(form.previewError)}
            </p>
          {:else if form?.moneyAction === kind && form.moneyError}
            <p
              data-testid={`${kind}-error`}
              role="alert"
              class="rounded-md border border-rose-900 bg-rose-950/40 px-3 py-2 text-sm text-rose-200"
            >
              {moneyErrorMessage(form.moneyError)}
            </p>
          {/if}

          {#if form?.moneyAction === kind && form.moneySuccess && form.moneyResult}
            <p
              data-testid={`${kind}-success`}
              role="status"
              class="rounded-md border border-emerald-900 bg-emerald-950/40 px-3 py-2 text-sm text-emerald-200"
            >
              {#if kind === 'loan'}
                Loan of {formatAmount(form.moneyResult.amount)} approved (fee:
                {formatAmount(form.moneyResult.fee ?? 0)}). New loan balance:
                <span class="tabular-nums">
                  {formatAmount(form.moneyResult.loan_balance_after ?? 0)}
                </span>.
              {:else if kind === 'donate'}
                Donated {formatAmount(form.moneyResult.amount)} to the treasury. New balance:
                <span class="tabular-nums">
                  {formatAmount(form.moneyResult.balance_after ?? 0)}
                </span>.
              {:else}
                Burned {formatAmount(form.moneyResult.amount)} from your in-game wallet.
              {/if}
            </p>
          {/if}

          <button
            type="submit"
            data-testid={`${kind}-preview-submit`}
            disabled={previewBusy || confirmBusy}
            aria-busy={previewBusy}
            class="rounded-md px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60 {kind ===
            'burn'
              ? 'bg-rose-600 text-white hover:bg-rose-500'
              : 'bg-sky-500 text-slate-950 hover:bg-sky-400'}"
          >
            {previewBusy
              ? 'Calculating…'
              : kind === 'loan'
                ? 'Preview Loan'
                : kind === 'donate'
                  ? 'Preview Donation'
                  : 'Preview Burn'}
          </button>
        </form>
      </div>
    {:else if activeTab === 'voucher'}
      <div class="space-y-4 rounded-xl border border-slate-800 bg-slate-900/60 p-5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="text-lg font-semibold">Redeem Voucher</h3>
          <StatusBadge tone="ok" label="Offline-safe" />
        </div>
        <p class="text-sm text-slate-400">
          Enter a reward voucher code (e.g. <span class="font-mono text-slate-200">V-A3F8K2</span>)
          to deposit funds directly into your bank account.
        </p>

        <form
          method="post"
          action="?/redeemVoucher"
          data-testid="voucher-form"
          class="space-y-4"
          novalidate
          use:enhance={onVoucherSubmit}
        >
          <div>
            <label for="voucher-code" class="block text-sm text-slate-300">Voucher code</label>
            <input
              id="voucher-code"
              data-testid="voucher-code"
              name="code"
              type="text"
              autocomplete="off"
              placeholder="V-A3F8K2"
              bind:value={voucherCode}
              disabled={voucherBusy}
              required
              class="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-slate-100 uppercase"
            />
          </div>

          {#if form?.voucherError}
            <p
              data-testid="voucher-error"
              role="alert"
              class="rounded-md border border-rose-900 bg-rose-950/40 px-3 py-2 text-sm text-rose-200"
            >
              {moneyErrorMessage(form.voucherError)}
            </p>
          {/if}

          {#if form?.voucherSuccess && form.voucherResult}
            <p
              data-testid="voucher-success"
              role="status"
              class="rounded-md border border-emerald-900 bg-emerald-950/40 px-3 py-2 text-sm text-emerald-200"
            >
              Redeemed voucher <span class="font-mono">{form.voucherResult.code}</span> for
              {formatAmount(form.voucherResult.amount)} ({form.voucherResult.reason}). New balance:
              <span class="tabular-nums">{formatAmount(form.voucherResult.balance_after)}</span>.
            </p>
          {/if}

          <button
            type="submit"
            data-testid="voucher-submit"
            disabled={voucherBusy}
            aria-busy={voucherBusy}
            class="rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {voucherBusy ? 'Redeeming…' : 'Redeem Voucher'}
          </button>
        </form>
      </div>
    {/if}
  </div>

  {#if activePreview}
    <form
      bind:this={confirmFormEl}
      method="post"
      action={`?/${activePreview.action}`}
      data-testid="money-confirm-form"
      class="hidden"
      use:enhance={onConfirmSubmit}
    >
      <input type="hidden" name="amount" value={activePreview.amount} />
      <input type="hidden" name="confirm_token" value={activePreview.confirm_token} />
      <input type="hidden" name="attempt_id" value={moneyAttemptId} />
    </form>

    <ConfirmModal
      bind:open={modalOpen}
      title={previewModalTitle(activePreview.action)}
      confirmLabel={previewConfirmLabel(activePreview.action)}
      tone={activePreview.action === 'burn' ? 'danger' : 'primary'}
      confirmPhrase={activePreview.action === 'burn' ? 'BURN' : undefined}
      busy={confirmBusy}
      onConfirm={triggerConfirmSubmit}
      onCancel={closeModal}
    >
      <div class="space-y-3" data-testid="money-preview-summary">
        <dl class="grid grid-cols-2 gap-2 rounded-lg border border-slate-800 bg-slate-950/70 p-3">
          <dt class="text-slate-400">Amount</dt>
          <dd class="text-right font-semibold text-slate-100 tabular-nums">
            {formatAmount(activePreview.amount)}
          </dd>
          <dt class="text-slate-400">Fee</dt>
          <dd data-testid="preview-fee" class="text-right tabular-nums">
            {formatAmount(activePreview.fee)}
          </dd>
          <dt class="text-slate-400">Net to wallet / treasury</dt>
          <dd data-testid="preview-net" class="text-right tabular-nums">
            {formatAmount(activePreview.net_amount)}
          </dd>
          {#if activePreview.action === 'loan' && activePreview.loan_balance_after != null}
            <dt class="text-slate-400">Loan balance before</dt>
            <dd class="text-right tabular-nums">
              {formatAmount(activePreview.loan_balance_before ?? 0)}
            </dd>
            <dt class="text-slate-400">Loan balance after</dt>
            <dd class="text-right font-semibold text-slate-100 tabular-nums">
              {formatAmount(activePreview.loan_balance_after)}
            </dd>
          {:else}
            <dt class="text-slate-400">Bank balance before</dt>
            <dd class="text-right tabular-nums">{formatAmount(activePreview.balance_before)}</dd>
            <dt class="text-slate-400">Bank balance after</dt>
            <dd class="text-right font-semibold text-slate-100 tabular-nums">
              {formatAmount(activePreview.balance_after)}
            </dd>
          {/if}
        </dl>

        {#if activePreview.warnings.length > 0}
          <ul
            data-testid="preview-warnings"
            class="list-disc space-y-1 rounded-lg border border-amber-900/70 bg-amber-950/30 py-2 pr-3 pl-7 text-xs text-amber-200"
          >
            {#each activePreview.warnings as warning, idx (idx)}
              <li>{warning}</li>
            {/each}
          </ul>
        {/if}
      </div>
    </ConfirmModal>
  {/if}
</Card>
