<script lang="ts">
  import { formatAmount, formatPercent } from '$lib/format';
  import type { BankResponse } from '$lib/types';

  let { bank }: { bank: BankResponse } = $props();
</script>

<section aria-label="Bank summary" class="card">
  <p class="text-xs tracking-wide text-slate-400 uppercase">Balance</p>
  <p data-testid="bank-balance" class="mt-1 text-3xl font-semibold tabular-nums">
    {formatAmount(bank.balance)}
  </p>

  <dl class="mt-5 grid gap-4 text-sm sm:grid-cols-2">
    <div>
      <dt class="text-slate-400">Loan balance</dt>
      <dd data-testid="bank-loan" class="mt-0.5 font-medium tabular-nums">
        {formatAmount(bank.loan_balance)}
      </dd>
    </div>
    <div>
      <dt class="text-slate-400">Max available loan</dt>
      <dd data-testid="bank-max-loan" class="mt-0.5 font-medium tabular-nums">
        {formatAmount(bank.max_loan)}
      </dd>
    </div>
    {#if bank.max_loan_reason}
      <div class="sm:col-span-2">
        <dt class="text-slate-400">Loan limit note</dt>
        <dd class="mt-0.5 text-slate-300">{bank.max_loan_reason}</dd>
      </div>
    {/if}
    <div>
      <dt class="text-slate-400">Credit score</dt>
      <dd data-testid="bank-credit" class="mt-0.5 font-medium tabular-nums">
        {bank.credit_score} · {bank.credit_label}
      </dd>
    </div>
    <div>
      <dt class="text-slate-400">Savings rate</dt>
      <dd data-testid="bank-saving-rate" class="mt-0.5 font-medium tabular-nums">
        {formatPercent(bank.saving_rate)}
      </dd>
    </div>
    <div>
      <dt class="text-slate-400">Repayment rate</dt>
      <dd data-testid="bank-repayment-rate" class="mt-0.5 font-medium tabular-nums">
        {formatPercent(bank.repayment_rate ?? 0)}
      </dd>
    </div>
    <div>
      <dt class="text-slate-400">Daily interest rate</dt>
      <dd data-testid="bank-interest-rate" class="mt-0.5 font-medium tabular-nums">
        {formatPercent(bank.interest_rate)}
      </dd>
    </div>
  </dl>

  {#if bank.npl}
    <div
      data-testid="npl-block"
      class="mt-5 rounded-lg border border-amber-900 bg-amber-950/30 p-3 text-sm text-amber-100"
    >
      <p class="font-medium">
        {bank.npl.is_npl ? 'Non-performing loan' : 'Repayment plan'}
      </p>
      <p class="mt-1 tabular-nums">
        Repaid {formatAmount(bank.npl.repaid)} of {formatAmount(bank.npl.required)} required over
        {bank.npl.period_days} days.
      </p>
    </div>
  {/if}
</section>
