import { page } from '@vitest/browser/context';
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { DeliveriesSummaryResponse } from '$lib/api/types/settings';
import DeliveriesSummaryPanel from './DeliveriesSummaryPanel.svelte';

it('renders cargo and daily summary rows', async () => {
  const summary: DeliveriesSummaryResponse = {
    character_guid: 'GUID001',
    character_name: 'Alpha',
    days: 30,
    totals: {
      count: 3,
      quantity: 9,
      payment: 700,
      subsidy: 75,
      total_earnings: 775,
    },
    by_cargo: [
      {
        cargo: 'Carrot Box',
        count: 1,
        quantity: 4,
        payment: 400,
        subsidy: 0,
        total_earnings: 400,
      },
    ],
    by_day: [
      {
        date: '2026-12-01',
        count: 3,
        quantity: 9,
        payment: 700,
        subsidy: 75,
        total_earnings: 775,
      },
    ],
  };

  await render(DeliveriesSummaryPanel, { summary });

  expect(page.getByTestId('cargo-summary-row').elements()).toHaveLength(1);
  expect(page.getByTestId('cargo-summary-row').element().textContent).toContain('Carrot Box');
  expect(page.getByTestId('day-summary-row').elements()).toHaveLength(1);
});
