import { page } from '@vitest/browser/context';
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { DELIVERIES_PAYLOAD } from '../../../test/fixtures/dashboard';
import DeliveryTable from './DeliveryTable.svelte';

it('DEL-W-01 renders one row per delivery from the payload', async () => {
  await render(DeliveryTable, { deliveries: DELIVERIES_PAYLOAD.deliveries });
  expect(page.getByTestId('delivery-row').elements()).toHaveLength(
    DELIVERIES_PAYLOAD.deliveries.length,
  );
  for (const row of DELIVERIES_PAYLOAD.deliveries) {
    await expect.element(page.getByText(row.cargo, { exact: true })).toBeVisible();
  }
});

it('DEL-W-03 shows an empty state when the window has no deliveries', async () => {
  await render(DeliveryTable, { deliveries: [] });
  await expect.element(page.getByTestId('deliveries-empty')).toHaveTextContent('No deliveries');
  expect(page.getByTestId('delivery-row').elements()).toHaveLength(0);
});
