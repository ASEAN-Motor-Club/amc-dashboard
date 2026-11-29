import { page } from '@vitest/browser/context';
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import WithdrawalForm from './WithdrawalForm.svelte';

it('CH-F-01 posts to the named action and only asks for a code on large amounts', async () => {
  await render(WithdrawalForm, { balance: 125_000, form: null });

  const form = page.getByTestId('withdraw-form').elements()[0] as Element;
  expect(form.getAttribute('action')).toBe('?/withdraw');
  expect(form.getAttribute('method')).toBe('post');
  expect(page.getByTestId('withdraw-confirmation').elements()).toHaveLength(0);

  await page.getByTestId('withdraw-amount').fill('1500000');
  await expect.element(page.getByTestId('withdraw-confirmation')).toBeVisible();

  await page.getByTestId('withdraw-amount').fill('25');
  expect(page.getByTestId('withdraw-confirmation').elements()).toHaveLength(0);
});

it('CH-F-02 renders distinct error messages without leaking backend codes', async () => {
  const { rerender } = await render(WithdrawalForm, {
    balance: 125_000,
    form: { error: 'insufficient' },
  });
  await expect.element(page.getByTestId('withdraw-error')).toHaveTextContent('balance');

  await rerender({ balance: 125_000, form: { error: 'offline' } });
  await expect.element(page.getByTestId('withdraw-error')).toHaveTextContent('online');

  await rerender({
    balance: 125_000,
    form: { error: 'confirmation_required', confirmation_code: 'ABC123' },
  });
  await expect.element(page.getByTestId('withdraw-error')).toHaveTextContent('confirmation code');
  await expect.element(page.getByTestId('withdraw-confirmation-code')).toHaveTextContent('ABC123');
});

it('CH-F-02 a successful withdrawal reports the new balance and journal id', async () => {
  await render(WithdrawalForm, {
    balance: 115_000,
    form: {
      success: true,
      withdrawal: { amount: 10_000, balance_after: 115_000, journal_id: 4242, status: 'ok' },
    },
  });

  await expect.element(page.getByTestId('withdraw-success')).toHaveTextContent('115,000');
  await expect.element(page.getByTestId('withdraw-success')).toHaveTextContent('4242');
});
