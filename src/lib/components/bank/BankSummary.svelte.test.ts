import { page } from '@vitest/browser/context';
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { BANK_NPL_PAYLOAD, BANK_PAYLOAD } from '../../../test/fixtures/dashboard';
import BankSummary from './BankSummary.svelte';

it('BANK-W-01 prints the payload hero numbers', async () => {
  await render(BankSummary, { bank: { ...BANK_PAYLOAD, repayment_rate: 0.5 } });

  await expect.element(page.getByTestId('bank-balance')).toHaveTextContent('125,000');
  await expect.element(page.getByTestId('bank-loan')).toHaveTextContent('40,000');
  await expect.element(page.getByTestId('bank-max-loan')).toHaveTextContent('300,000');
  await expect.element(page.getByTestId('bank-credit')).toHaveTextContent('720');
  await expect.element(page.getByTestId('bank-credit')).toHaveTextContent('Good');
  await expect.element(page.getByTestId('bank-saving-rate')).toHaveTextContent('2.2%');
  await expect.element(page.getByTestId('bank-repayment-rate')).toHaveTextContent('50%');
  await expect.element(page.getByTestId('bank-interest-rate')).toHaveTextContent('2.2%');
});

it('BANK-W-02 only renders the NPL block when the payload has one', async () => {
  const { rerender } = await render(BankSummary, { bank: BANK_PAYLOAD });
  expect(page.getByTestId('npl-block').elements()).toHaveLength(0);

  await rerender({ bank: BANK_NPL_PAYLOAD });
  expect(page.getByTestId('npl-block').elements()).toHaveLength(1);
  await expect.element(page.getByTestId('npl-block')).toHaveTextContent('Non-performing loan');
  await expect.element(page.getByTestId('npl-block')).toHaveTextContent('1,000 of 5,000');
  await expect.element(page.getByTestId('npl-block')).toHaveTextContent('30 days');
});
