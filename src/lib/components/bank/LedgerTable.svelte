<script lang="ts">
  import { formatAmount, formatDate, formatSignedAmount } from '$lib/format';
  import type { LedgerDirection, LedgerItem } from '$lib/ledger';
  import Table from '$lib/components/ui/Table.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';

  let {
    items,
    page,
    limit,
    total,
    direction,
    hasMore,
    seriesDays,
  }: {
    items: LedgerItem[];
    page: number;
    limit: number;
    total: number;
    direction: LedgerDirection;
    hasMore: boolean;
    seriesDays?: number;
  } = $props();

  const directions: LedgerDirection[] = ['all', 'debit', 'credit'];

  // Explicit query parts keep Prev/Next and the filters round-trippable.
  const href = (targetPage: number, targetDirection: LedgerDirection): string =>
    `/bank?page=${targetPage}&limit=${limit}&direction=${targetDirection}${seriesDays !== undefined ? `&series=${seriesDays}` : ''}`;

  const start = $derived(total === 0 ? 0 : (page - 1) * limit + 1);
  const end = $derived(total === 0 ? 0 : Math.min(page * limit, total));
</script>

<section aria-label="Bank ledger" class="card">
  <div class="flex flex-wrap items-center justify-between gap-3">
    <h2 class="text-lg font-semibold">Recent ledger</h2>
    <nav aria-label="Ledger direction" class="flex flex-wrap gap-2 text-xs">
      {#each directions as option (option)}
        <a
          href={href(1, option)}
          data-testid={`ledger-direction-${option}`}
          aria-current={option === direction ? 'page' : undefined}
          class="rounded-md border border-slate-700 px-2.5 py-1 font-medium capitalize {option ===
          direction
            ? 'bg-slate-700 text-slate-50'
            : 'text-slate-300 hover:bg-slate-800'}"
        >
          {option}
        </a>
      {/each}
    </nav>
  </div>

  <div class="mt-3">
    <Table
      caption={`Bank ledger entries, page ${page}`}
      testid="ledger-table"
      className="min-w-[52rem]"
    >
      <thead>
        <tr>
          <th scope="col" class="py-2 pr-4">Date</th>
          <th scope="col" class="py-2 pr-4">Created</th>
          <th scope="col" class="py-2 pr-4">ID</th>
          <th scope="col" class="py-2 pr-4">Journal</th>
          <th scope="col" class="py-2 pr-4">Description</th>
          <th scope="col" class="py-2 pr-4 text-right">Debit</th>
          <th scope="col" class="py-2 pr-4 text-right">Credit</th>
          <th scope="col" class="py-2 pr-4 text-right">Amount</th>
          <th scope="col" class="py-2 text-right">Account</th>
        </tr>
      </thead>
      <tbody>
        {#each items as item (item.id)}
          <tr data-testid="ledger-row" class="border-t border-slate-800">
            <td class="py-2 pr-4 whitespace-nowrap text-slate-300">{formatDate(item.date)}</td>
            <td class="py-2 pr-4 whitespace-nowrap text-slate-400">
              {formatDate(item.created_at, true)}
            </td>
            <td class="py-2 pr-4 text-slate-400 tabular-nums">{item.id}</td>
            <td class="py-2 pr-4 text-slate-300 tabular-nums">{item.journal_id}</td>
            <td class="py-2 pr-4">{item.description}</td>
            <td class="py-2 pr-4 text-right tabular-nums">{formatAmount(Number(item.debit))}</td>
            <td class="py-2 pr-4 text-right tabular-nums">{formatAmount(Number(item.credit))}</td>
            <td
              class="py-2 pr-4 text-right font-medium tabular-nums {item.amount < 0
                ? 'text-rose-300'
                : 'text-emerald-300'}"
            >
              {formatSignedAmount(item.amount)}
            </td>
            <td class="py-2 text-right text-slate-300">{item.account_name}</td>
          </tr>
        {/each}
      </tbody>
    </Table>
  </div>

  {#if items.length === 0}
    <EmptyState testid="ledger-empty" message="No ledger entries yet." />
  {/if}

  <div class="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
    <span data-testid="ledger-position" class="text-slate-400 tabular-nums">
      {start}–{end} of {total}
    </span>
    <div class="flex gap-3">
      {#if page > 1}
        <a
          href={href(page - 1, direction)}
          data-testid="ledger-prev"
          class="rounded-md border border-slate-700 px-3 py-1 text-slate-200 hover:bg-slate-800"
        >
          Prev
        </a>
      {:else}
        <span
          data-testid="ledger-prev"
          aria-disabled="true"
          class="rounded-md px-3 py-1 text-slate-600"
        >
          Prev
        </span>
      {/if}
      {#if hasMore}
        <a
          href={href(page + 1, direction)}
          data-testid="ledger-next"
          class="rounded-md border border-slate-700 px-3 py-1 text-slate-200 hover:bg-slate-800"
        >
          Next
        </a>
      {/if}
    </div>
  </div>
</section>
