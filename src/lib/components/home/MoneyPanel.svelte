<script lang="ts">
  import { formatAmount, formatPercent } from '$lib/format';
  import type { BankResponse } from '$lib/types';

  let { bank }: { bank: BankResponse } = $props();

  const loanUsed = $derived(
    bank.max_loan > 0 ? Math.min(100, Math.round((bank.loan_balance / bank.max_loan) * 100)) : 0,
  );
</script>

<section class="card" aria-label="Money">
  <div class="flex items-baseline justify-between gap-2">
    <h2 class="card-title">Money</h2>
    <a href="/bank" class="text-accent hover:text-accent-hover text-sm">Open bank</a>
  </div>

  <dl class="mt-3 space-y-3 text-sm">
    <div class="flex items-baseline justify-between gap-2">
      <dt class="text-fg-muted">Balance</dt>
      <dd data-testid="home-balance" class="text-fg font-mono text-lg font-semibold tabular-nums">
        {formatAmount(bank.balance)}
      </dd>
    </div>
    <div class="flex items-baseline justify-between gap-2">
      <dt class="text-fg-muted">Outstanding loan</dt>
      <dd data-testid="home-loan" class="text-fg font-mono font-medium tabular-nums">
        {formatAmount(bank.loan_balance)}
        <span class="text-fg-muted font-sans text-xs">of {formatAmount(bank.max_loan)}</span>
      </dd>
    </div>
    <div class="bg-sunk h-1.5 overflow-hidden">
      <div class="bg-warn h-full" style="width: {loanUsed}%"></div>
    </div>
    <div class="flex items-baseline justify-between gap-2">
      <dt class="text-fg-muted">Credit</dt>
      <dd data-testid="home-credit" class="text-fg font-medium">
        {bank.credit_label}
        <span class="text-fg-muted font-mono tabular-nums">({bank.credit_score})</span>
      </dd>
    </div>
    <div class="flex items-baseline justify-between gap-2">
      <dt class="text-fg-muted">Savings rate</dt>
      <dd class="text-fg font-mono font-medium tabular-nums">{formatPercent(bank.saving_rate)}</dd>
    </div>
  </dl>

  {#if bank.npl && bank.npl.is_npl}
    <p class="state-warning mt-3 text-xs" data-testid="home-npl">
      Loan repayment overdue — {formatAmount(bank.npl.repaid)} of
      {formatAmount(bank.npl.required)} repaid this period.
    </p>
  {/if}
</section>
