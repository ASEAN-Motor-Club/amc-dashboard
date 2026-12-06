import { page } from '@vitest/browser/context';
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import LedgerTable from './LedgerTable.svelte';
import type { LedgerItem } from '../../ledger';

const items: LedgerItem[] = [
  {
    id: 21,
    journal_id: 9001,
    date: '2026-11-28',
    created_at: '2026-11-28T12:34:00Z',
    description: 'Delivery payout',
    debit: '0',
    credit: '10000',
    amount: 10_000,
    account_name: 'Bank',
  },
  {
    id: 20,
    journal_id: 9000,
    date: '2026-11-27',
    created_at: '2026-11-27T09:00:00Z',
    description: 'Loan repayment',
    debit: '2500',
    credit: '0',
    amount: -2_500,
    account_name: 'Loan',
  },
];

const base = { items, page: 1, limit: 50, total: 2, direction: 'all' as const, hasMore: false };

it('CH-B-02 renders every ledger detail column and one row per item', async () => {
  await render(LedgerTable, base);

  expect(page.getByTestId('ledger-row').elements()).toHaveLength(2);
  const headers = page
    .getByRole('columnheader')
    .elements()
    .map((el) => el.textContent?.trim());
  expect(headers).toEqual([
    'Date',
    'Created',
    'ID',
    'Journal',
    'Description',
    'Debit',
    'Credit',
    'Amount',
    'Account',
  ]);
  const first = page.getByTestId('ledger-row').elements()[0] as Element;
  expect(first.textContent).toContain('28 Nov 2026');
  expect(first.textContent).toContain('9001');
  expect(first.textContent).toContain('10,000');
  expect(first.textContent).toContain('Bank');
  const last = page.getByTestId('ledger-row').elements()[1] as Element;
  expect(last.textContent).toContain('2,500');
  expect(last.textContent).toContain('Loan');
});

it('CH-B-02 Prev is disabled on page 1 and Next links to the next page when more exists', async () => {
  const { rerender } = await render(LedgerTable, base);
  expect(
    (page.getByTestId('ledger-prev').elements()[0] as Element).getAttribute('href'),
  ).toBeNull();
  expect(page.getByTestId('ledger-next').elements()).toHaveLength(0);

  await rerender({ ...base, page: 2, hasMore: true, total: 120 });
  const prev = page.getByTestId('ledger-prev').elements()[0] as Element;
  const next = page.getByTestId('ledger-next').elements()[0] as Element;
  expect(prev.getAttribute('href')).toBe('/bank?page=1&limit=50&direction=all');
  expect(next.getAttribute('href')).toBe('/bank?page=3&limit=50&direction=all');
  await expect.element(page.getByTestId('ledger-position')).toHaveTextContent('51–100 of 120');
});

it('CH-B-02 direction filters are exposed as links with the current one marked', async () => {
  await render(LedgerTable, { ...base, direction: 'debit' });
  for (const direction of ['all', 'debit', 'credit']) {
    const link = page.getByTestId(`ledger-direction-${direction}`).elements()[0] as Element;
    expect(link.getAttribute('href')).toBe(`/bank?page=1&limit=50&direction=${direction}`);
  }
  expect(
    (page.getByTestId('ledger-direction-debit').elements()[0] as Element).getAttribute(
      'aria-current',
    ),
  ).toBe('page');
});

it('CH-B-02 an empty page renders a message but keeps the controls', async () => {
  await render(LedgerTable, { ...base, items: [], total: 0 });
  await expect.element(page.getByTestId('ledger-empty')).toHaveTextContent('No ledger entries');
});

it('preserves seriesDays query parameter across pagination and direction links', async () => {
  await render(LedgerTable, { ...base, page: 2, hasMore: true, total: 120, seriesDays: 90 });

  expect((page.getByTestId('ledger-prev').elements()[0] as Element).getAttribute('href')).toBe(
    '/bank?page=1&limit=50&direction=all&series=90',
  );
  expect((page.getByTestId('ledger-next').elements()[0] as Element).getAttribute('href')).toBe(
    '/bank?page=3&limit=50&direction=all&series=90',
  );
  expect(
    (page.getByTestId('ledger-direction-credit').elements()[0] as Element).getAttribute('href'),
  ).toBe('/bank?page=1&limit=50&direction=credit&series=90');
});

it('A11Y-TBL-04 ledger table has a name, column scopes and a keyboard-scrollable region', async () => {
  await render(LedgerTable, base);

  const table = page.getByTestId('ledger-table').elements()[0] as Element;
  expect(table.querySelector('caption')?.textContent).toContain('Bank ledger entries, page 1');
  const headers = page.getByRole('columnheader').elements();
  expect(headers.every((header) => header.getAttribute('scope') === 'col')).toBe(true);
  expect(headers).toHaveLength(9);

  const region = page
    .getByRole('region', { name: /Bank ledger entries, page 1/ })
    .elements()[0] as Element;
  expect(region.getAttribute('tabindex')).toBe('0');
});
