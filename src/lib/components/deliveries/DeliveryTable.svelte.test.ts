import { page } from '@vitest/browser/context';
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { DELIVERIES_PAYLOAD } from '../../../test/fixtures/dashboard';
import DeliveryTable from './DeliveryTable.svelte';

it('DEL-W-01 renders one row per delivery from the payload with route, subsidy and RP badge', async () => {
  await render(DeliveryTable, {
    deliveries: DELIVERIES_PAYLOAD.deliveries,
    totals: { ...DELIVERIES_PAYLOAD.totals, count: 12 },
  });
  expect(page.getByTestId('delivery-row').elements()).toHaveLength(
    DELIVERIES_PAYLOAD.deliveries.length,
  );
  for (const row of DELIVERIES_PAYLOAD.deliveries) {
    await expect.element(page.getByText(row.cargo, { exact: true })).toBeVisible();
  }
  await expect.element(page.getByText('Bangkok Depot → Chiang Mai Depot')).toBeVisible();
  await expect.element(page.getByTestId('rp-badge')).toHaveTextContent('RP');
  await expect
    .element(page.getByTestId('deliveries-truncated'))
    .toHaveTextContent('Showing latest 2 of 12');
});

it('DEL-W-03 shows an empty state when the window has no deliveries', async () => {
  await render(DeliveryTable, { deliveries: [] });
  await expect.element(page.getByTestId('deliveries-empty')).toHaveTextContent('No deliveries');
  expect(page.getByTestId('delivery-row').elements()).toHaveLength(0);
});

it('A11Y-TBL-01 exposes a real header row with column scopes and a caption', async () => {
  await render(DeliveryTable, { deliveries: DELIVERIES_PAYLOAD.deliveries });

  const table = page
    .getByRole('table', { name: 'Deliveries in this window' })
    .elements()[0] as Element;
  expect(table).toBeTruthy();
  expect(table.querySelector('caption')?.textContent?.trim()).toBe('Deliveries in this window');

  const headers = page.getByRole('columnheader').elements();
  expect(headers.map((header) => header.textContent?.trim())).toEqual([
    'Date',
    'Cargo',
    'Route',
    'Quantity',
    'Payment',
    'Subsidy',
    'Job',
  ]);
  expect(headers.every((header) => header.getAttribute('scope') === 'col')).toBe(true);
});
