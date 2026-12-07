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
      <h2 class="card-title mb-0">Money desk</h2>
      <p class="text-fg-muted mt-0.5 text-xs">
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
      <div class="bg-panel space-y-4 p-5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="font-display text-fg text-lg font-semibold">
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
          <div class="text-fg-secondary grid gap-2 text-sm sm:grid-cols-3">
            <p>
              Available headroom:
              <span class="text-fg font-mono font-semibold tabular-nums">
                {formatAmount(loanHeadroom)}
              </span>
            </p>
            <p>
              Credit:
              <span class="text-fg font-mono font-semibold tabular-nums">
                {bank.credit_score} · {bank.credit_label}
              </span>
            </p>
            <p class="sm:text-right">
              <a href="/loans" class="text-accent hover:text-accent-hover underline">
                Credit bands &amp; NPL details
              </a>
            </p>
          </div>
          <p class="text-fg-muted text-xs">
            Requires at least one completed in-game delivery. Loan funds are sent to your wallet;
            repayment is deducted automatically from future earnings.
          </p>
        {:else if kind === 'donate'}
          <p class="text-fg-muted text-sm">
            Available balance:
            <span class="text-fg font-mono font-medium tabular-nums">
              {formatAmount(bank.balance)}
            </span>. Donations transfer from your checking account to the ASEAN Treasury.
          </p>
        {:else}
          <p class="text-fg-muted text-sm">
            Available balance reference:
            <span class="text-fg font-mono font-medium tabular-nums">
              {formatAmount(bank.balance)}
            </span>. Burning removes cash permanently from your in-game wallet.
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
            <label for={`${kind}-amount`} class="text-fg-secondary block text-sm">Amount</label>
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
              class="input-field mt-1 w-full font-mono text-sm tabular-nums"
            />
          </div>

          {#if clientAmountError[kind]}
            <p data-testid={`${kind}-error`} role="alert" class="state-error">
              {clientAmountError[kind]}
            </p>
          {:else if form?.previewAction === kind && form.previewError}
            <p data-testid={`${kind}-error`} role="alert" class="state-error">
              {moneyErrorMessage(form.previewError)}
            </p>
          {:else if form?.moneyAction === kind && form.moneyError}
            <p data-testid={`${kind}-error`} role="alert" class="state-error">
              {moneyErrorMessage(form.moneyError)}
            </p>
          {/if}

          {#if form?.moneyAction === kind && form.moneySuccess && form.moneyResult}
            <p
              data-testid={`${kind}-success`}
              role="status"
              class="border-ok bg-ok-soft text-ok border-l-2 px-3 py-2 text-sm"
            >
              {#if kind === 'loan'}
                Loan of {formatAmount(form.moneyResult.amount)} approved (fee:
                {formatAmount(form.moneyResult.fee ?? 0)}). New loan balance:
                <span class="font-mono tabular-nums">
                  {formatAmount(form.moneyResult.loan_balance_after ?? 0)}
                </span>.
              {:else if kind === 'donate'}
                Donated {formatAmount(form.moneyResult.amount)} to the treasury. New balance:
                <span class="font-mono tabular-nums">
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
            class={kind === 'burn' ? 'btn-danger' : 'btn-primary'}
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
      <div class="bg-panel space-y-4 p-5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="font-display text-fg text-lg font-semibold">Redeem Voucher</h3>
          <StatusBadge tone="ok" label="Offline-safe" />
        </div>
        <p class="text-fg-muted text-sm">
          Enter a reward voucher code (e.g. <span class="text-fg font-mono">V-A3F8K2</span>) to
          deposit funds directly into your bank account.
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
            <label for="voucher-code" class="text-fg-secondary block text-sm">Voucher code</label>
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
              class="input-field mt-1 w-full font-mono text-sm"
            />
          </div>

          {#if form?.voucherError}
            <p data-testid="voucher-error" role="alert" class="state-error">
              {moneyErrorMessage(form.voucherError)}
            </p>
          {/if}

          {#if form?.voucherSuccess && form.voucherResult}
            <p
              data-testid="voucher-success"
              role="status"
              class="border-ok bg-ok-soft text-ok border-l-2 px-3 py-2 text-sm"
            >
              Redeemed voucher <span class="font-mono">{form.voucherResult.code}</span> for
              {formatAmount(form.voucherResult.amount)} ({form.voucherResult.reason}). New balance:
              <span class="font-mono tabular-nums">
                {formatAmount(form.voucherResult.balance_after)}
              </span>.
            </p>
          {/if}

          <button
            type="submit"
            data-testid="voucher-submit"
            disabled={voucherBusy}
            aria-busy={voucherBusy}
            class="btn-primary"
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
        <dl class="border-rule bg-panel grid grid-cols-2 gap-2 border-t border-b p-3">
          <dt class="text-fg-muted">Amount</dt>
          <dd class="text-fg text-right font-mono font-semibold tabular-nums">
            {formatAmount(activePreview.amount)}
          </dd>
          <dt class="text-fg-muted">Fee</dt>
          <dd data-testid="preview-fee" class="text-right font-mono tabular-nums">
            {formatAmount(activePreview.fee)}
          </dd>
          <dt class="text-fg-muted">Net to wallet / treasury</dt>
          <dd data-testid="preview-net" class="text-right font-mono tabular-nums">
            {formatAmount(activePreview.net_amount)}
          </dd>
          {#if activePreview.action === 'loan' && activePreview.loan_balance_after != null}
            <dt class="text-fg-muted">Loan balance before</dt>
            <dd class="text-right font-mono tabular-nums">
              {formatAmount(activePreview.loan_balance_before ?? 0)}
            </dd>
            <dt class="text-fg-muted">Loan balance after</dt>
            <dd class="text-fg text-right font-mono font-semibold tabular-nums">
              {formatAmount(activePreview.loan_balance_after)}
            </dd>
          {:else}
            <dt class="text-fg-muted">Bank balance before</dt>
            <dd class="text-right font-mono tabular-nums">
              {formatAmount(activePreview.balance_before)}
            </dd>
            <dt class="text-fg-muted">Bank balance after</dt>
            <dd class="text-fg text-right font-mono font-semibold tabular-nums">
              {formatAmount(activePreview.balance_after)}
            </dd>
          {/if}
        </dl>

        {#if activePreview.warnings.length > 0}
          <ul
            data-testid="preview-warnings"
            class="state-warning list-disc space-y-1 py-2 pr-3 pl-7 text-xs"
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
