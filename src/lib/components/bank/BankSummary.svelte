<script lang="ts">
  import { formatAmount, formatPercent } from '$lib/format';
  import type { BankResponse } from '$lib/types';

  let { bank }: { bank: BankResponse } = $props();
</script>

<section aria-label="Bank summary" class="card">
  <p class="text-fg-muted text-xs font-medium">Balance</p>
  <p data-testid="bank-balance" class="text-fg mt-1 font-mono text-3xl font-semibold tabular-nums">
    {formatAmount(bank.balance)}
  </p>

  <dl class="mt-5 grid gap-4 text-sm sm:grid-cols-2">
    <div>
      <dt class="text-fg-muted">Loan balance</dt>
      <dd data-testid="bank-loan" class="text-fg mt-0.5 font-mono font-medium tabular-nums">
        {formatAmount(bank.loan_balance)}
      </dd>
    </div>
    <div>
      <dt class="text-fg-muted">Max available loan</dt>
      <dd data-testid="bank-max-loan" class="text-fg mt-0.5 font-mono font-medium tabular-nums">
        {formatAmount(bank.max_loan)}
      </dd>
    </div>
    {#if bank.max_loan_reason}
      <div class="sm:col-span-2">
        <dt class="text-fg-muted">Loan limit note</dt>
        <dd class="text-fg-secondary mt-0.5">{bank.max_loan_reason}</dd>
      </div>
    {/if}
    <div>
      <dt class="text-fg-muted">Credit score</dt>
      <dd data-testid="bank-credit" class="text-fg mt-0.5 font-mono font-medium tabular-nums">
        {bank.credit_score} · {bank.credit_label}
      </dd>
    </div>
    <div>
      <dt class="text-fg-muted">Savings rate</dt>
      <dd data-testid="bank-saving-rate" class="text-fg mt-0.5 font-mono font-medium tabular-nums">
        {formatPercent(bank.saving_rate)}
      </dd>
    </div>
    <div>
      <dt class="text-fg-muted">Repayment rate</dt>
      <dd
        data-testid="bank-repayment-rate"
        class="text-fg mt-0.5 font-mono font-medium tabular-nums"
      >
        {formatPercent(bank.repayment_rate ?? 0)}
      </dd>
    </div>
    <div>
      <dt class="text-fg-muted">Daily interest rate</dt>
      <dd
        data-testid="bank-interest-rate"
        class="text-fg mt-0.5 font-mono font-medium tabular-nums"
      >
        {formatPercent(bank.interest_rate)}
      </dd>
    </div>
  </dl>

  {#if bank.npl}
    <div data-testid="npl-block" class="state-warning mt-5">
      <p class="font-medium">
        {bank.npl.is_npl ? 'Non-performing loan' : 'Repayment plan'}
      </p>
      <p class="mt-1 font-mono tabular-nums">
        Repaid {formatAmount(bank.npl.repaid)} of {formatAmount(bank.npl.required)} required over
        {bank.npl.period_days} days.
      </p>
    </div>
  {/if}
</section>
