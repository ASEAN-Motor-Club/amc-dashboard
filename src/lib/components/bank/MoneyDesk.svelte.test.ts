import { page } from '@vitest/browser/context';
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { BANK_PAYLOAD } from '../../../test/fixtures/dashboard';
import MoneyDesk from './MoneyDesk.svelte';

const ATTEMPT_ID = '11111111-1111-4111-8111-111111111111';

it('renders all 5 tabs and switches panels interactively', async () => {
  await render(MoneyDesk, { bank: BANK_PAYLOAD, attemptId: ATTEMPT_ID, form: null });

  for (const label of ['Withdraw', 'Loan', 'Donate', 'Redeem Voucher', 'Burn']) {
    await expect.element(page.getByRole('tab', { name: label })).toBeVisible();
  }
  await expect.element(page.getByTestId('withdraw-form')).toBeVisible();

  await page.getByRole('tab', { name: 'Loan' }).click();
  await expect.element(page.getByTestId('loan-preview-form')).toBeVisible();

  await page.getByRole('tab', { name: 'Donate' }).click();
  await expect.element(page.getByTestId('donate-preview-form')).toBeVisible();

  await page.getByRole('tab', { name: 'Redeem Voucher' }).click();
  await expect.element(page.getByTestId('voucher-form')).toBeVisible();

  await page.getByRole('tab', { name: 'Burn' }).click();
  await expect.element(page.getByTestId('burn-preview-form')).toBeVisible();
});

it('shows fee preview modal for loan and requires typed BURN phrase for burn', async () => {
  const { rerender } = await render(MoneyDesk, {
    bank: BANK_PAYLOAD,
    attemptId: ATTEMPT_ID,
    form: {
      previewAction: 'loan',
      previewAmount: '25000',
      preview: {
        confirm_token: 'tok-loan-1',
        action: 'loan',
        amount: 25_000,
        fee: 2_500,
        net_amount: 25_000,
        balance_before: 125_000,
        balance_after: 125_000,
        loan_balance_before: 40_000,
        loan_balance_after: 67_500,
        warnings: ['Loan proceeds are credited to your in-game wallet.'],
        requires_online: true,
      },
    },
  });

  await expect.element(page.getByRole('dialog')).toBeVisible();
  await expect.element(page.getByTestId('preview-fee')).toHaveTextContent('2,500');
  await expect.element(page.getByTestId('preview-warnings')).toHaveTextContent('in-game wallet');
  await expect.element(page.getByRole('button', { name: 'Take Loan' })).toBeEnabled();

  await rerender({
    bank: BANK_PAYLOAD,
    attemptId: ATTEMPT_ID,
    form: {
      previewAction: 'burn',
      previewAmount: '10000',
      preview: {
        confirm_token: 'tok-burn-1',
        action: 'burn',
        amount: 10_000,
        fee: 0,
        net_amount: 10_000,
        balance_before: 125_000,
        balance_after: 125_000,
        warnings: ['Burning funds is permanent and cannot be undone.'],
        requires_online: true,
      },
    },
  });

  const burnBtn = page.getByRole('button', { name: 'Burn Funds' });
  await expect.element(burnBtn).toBeDisabled();
  await page.getByRole('textbox', { name: 'Type BURN to confirm' }).fill('BURN');
  await expect.element(burnBtn).toBeEnabled();
});

it('renders voucher success and error states', async () => {
  const { rerender } = await render(MoneyDesk, {
    bank: BANK_PAYLOAD,
    attemptId: ATTEMPT_ID,
    form: {
      voucherSuccess: true,
      voucherResult: {
        status: 'ok',
        character_guid: BANK_PAYLOAD.character_guid!,
        code: 'V-PRIZE1',
        amount: 50_000,
        reason: 'Race Winner',
        balance_after: 175_000,
      },
    },
  });

  await expect.element(page.getByTestId('voucher-success')).toHaveTextContent('50,000');
  await expect.element(page.getByTestId('voucher-success')).toHaveTextContent('V-PRIZE1');

  await rerender({
    bank: BANK_PAYLOAD,
    attemptId: ATTEMPT_ID,
    form: { voucherError: 'voucher_already_claimed', voucherCode: 'V-PRIZE1' },
  });
  await expect.element(page.getByTestId('voucher-error')).toHaveTextContent('already been claimed');
});
