<script lang="ts">
  import { formatDate, formatSignedAmount } from '$lib/format';
  import type { LedgerEntry } from '$lib/types';

  let { entries }: { entries: LedgerEntry[] } = $props();
</script>

<section aria-label="Bank ledger" class="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
  <h2 class="text-lg font-semibold">Recent ledger</h2>
  <div class="mt-3 overflow-x-auto">
    <table class="w-full min-w-[34rem] text-left text-sm">
      <thead class="text-xs tracking-wide text-slate-400 uppercase">
        <tr>
          <th scope="col" class="py-2 pr-4">Date</th>
          <th scope="col" class="py-2 pr-4">Description</th>
          <th scope="col" class="py-2 text-right">Amount</th>
        </tr>
      </thead>
      <tbody>
        {#each entries as entry, index (index)}
          <tr data-testid="ledger-row" class="border-t border-slate-800">
            <td class="py-2 pr-4 whitespace-nowrap text-slate-300">{formatDate(entry.date)}</td>
            <td class="py-2 pr-4">{entry.description}</td>
            <td
              class="py-2 text-right font-medium tabular-nums {entry.amount < 0
                ? 'text-rose-300'
                : 'text-emerald-300'}"
            >
              {formatSignedAmount(entry.amount)}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  {#if entries.length === 0}
    <p data-testid="ledger-empty" class="mt-3 text-sm text-slate-400">No ledger entries yet.</p>
  {/if}
</section>
