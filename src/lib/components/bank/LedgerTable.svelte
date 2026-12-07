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
    <h2 class="card-title mb-0">Recent ledger</h2>
    <nav aria-label="Ledger direction" class="flex flex-wrap gap-1.5 text-xs">
      {#each directions as option (option)}
        <a
          href={href(1, option)}
          data-testid={`ledger-direction-${option}`}
          aria-current={option === direction ? 'page' : undefined}
          class="rounded-[2px] px-2.5 py-1 font-medium capitalize transition {option === direction
            ? 'bg-accent text-on-accent'
            : 'bg-panel text-fg-secondary hover:bg-hover hover:text-fg'}"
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
          <tr data-testid="ledger-row" class="border-rule border-t">
            <td class="text-fg-secondary py-2 pr-4 whitespace-nowrap">{formatDate(item.date)}</td>
            <td class="text-fg-muted py-2 pr-4 font-mono whitespace-nowrap">
              {formatDate(item.created_at, true)}
            </td>
            <td class="text-fg-muted py-2 pr-4 font-mono tabular-nums">{item.id}</td>
            <td class="text-fg-secondary py-2 pr-4 font-mono tabular-nums">{item.journal_id}</td>
            <td class="py-2 pr-4">{item.description}</td>
            <td class="py-2 pr-4 text-right font-mono tabular-nums">
              {formatAmount(Number(item.debit))}
            </td>
            <td class="py-2 pr-4 text-right font-mono tabular-nums">
              {formatAmount(Number(item.credit))}
            </td>
            <td
              class="py-2 pr-4 text-right font-mono font-medium tabular-nums {item.amount < 0
                ? 'text-danger'
                : 'text-ok'}"
            >
              {formatSignedAmount(item.amount)}
            </td>
            <td class="text-fg-secondary py-2 text-right">{item.account_name}</td>
          </tr>
        {/each}
      </tbody>
    </Table>
  </div>

  {#if items.length === 0}
    <EmptyState testid="ledger-empty" message="No ledger entries yet." />
  {/if}

  <div class="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
    <span data-testid="ledger-position" class="text-fg-muted font-mono tabular-nums">
      {start}–{end} of {total}
    </span>
    <div class="flex gap-2">
      {#if page > 1}
        <a
          href={href(page - 1, direction)}
          data-testid="ledger-prev"
          class="btn-secondary px-3 py-1 text-xs"
        >
          Prev
        </a>
      {:else}
        <span
          data-testid="ledger-prev"
          aria-disabled="true"
          class="text-fg-muted inline-flex items-center px-3 py-1 text-xs opacity-50"
        >
          Prev
        </span>
      {/if}
      {#if hasMore}
        <a
          href={href(page + 1, direction)}
          data-testid="ledger-next"
          class="btn-secondary px-3 py-1 text-xs"
        >
          Next
        </a>
      {/if}
    </div>
  </div>
</section>
