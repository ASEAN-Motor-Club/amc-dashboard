import { page } from '@vitest/browser/context';
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { BANK_PAYLOAD } from '../../../test/fixtures/dashboard';
import LedgerTable from './LedgerTable.svelte';

it('BANK-W-01 renders exactly one row per ledger entry with a human date', async () => {
  await render(LedgerTable, { entries: BANK_PAYLOAD.ledger });

  expect(page.getByTestId('ledger-row').elements()).toHaveLength(BANK_PAYLOAD.ledger.length);
  await expect.element(page.getByRole('cell', { name: '28 Nov 2026' })).toBeVisible();
  await expect.element(page.getByTestId('ledger-row').first()).toHaveTextContent('+10,000');
  await expect.element(page.getByTestId('ledger-row').last()).toHaveTextContent('-2,500');
});

it('BANK-W-03 shows an empty state when there are no entries', async () => {
  const { rerender } = await render(LedgerTable, { entries: BANK_PAYLOAD.ledger });
  expect(page.getByTestId('ledger-row').elements()).toHaveLength(2);

  await rerender({ entries: [] });
  expect(page.getByTestId('ledger-row').elements()).toHaveLength(0);
  await expect.element(page.getByTestId('ledger-empty')).toHaveTextContent('No ledger entries');
});
