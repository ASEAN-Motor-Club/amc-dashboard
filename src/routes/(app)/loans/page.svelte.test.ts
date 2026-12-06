import { page } from '@vitest/browser/context';
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { GUID_DRIVER } from '../../../test/fixtures/dashboard';
import LoansPage from './+page.svelte';

it('renders credit band highlight, NPL progress bar, auto-repayment explanation, and history rows', async () => {
  await render(LoansPage, {
    data: {
      loans: {
        state: 'ok',
        data: {
          character_guid: GUID_DRIVER,
          character_name: 'TestDriver',
          credit_score: 145,
          credit_label: 'Very Good',
          loan_balance: 600_000,
          max_loan: 1_200_000,
          max_loan_reason: null,
          repayment_rate: 0.5,
          npl: {
            period_days: 7,
            is_npl: true,
            repaid: 30_000,
            required: 60_000,
            min_repayment_rate: 0.1,
          },
          history: [
            {
              id: 10,
              journal_id: 201,
              date: '2026-12-01',
              created_at: '2026-12-01T12:00:00Z',
              description: 'Player Loan',
              debit: 600_000,
              credit: 0,
              amount: 600_000,
              kind: 'loan',
            },
            {
              id: 11,
              journal_id: 202,
              date: '2026-12-02',
              created_at: '2026-12-02T12:00:00Z',
              description: 'Player Loan Repayment',
              debit: 0,
              credit: 30_000,
              amount: -30_000,
              kind: 'repayment',
            },
          ],
        },
      },
    } as never,
  });

  await expect.element(page.getByTestId('loans-balance')).toHaveTextContent('600,000');
  await expect.element(page.getByTestId('loans-credit-badge')).toHaveTextContent('145 · Very Good');
  await expect
    .element(page.getByTestId('loans-npl-status'))
    .toHaveTextContent('Non-Performing Loan');
  await expect.element(page.getByTestId('loans-npl-progress')).toHaveTextContent('50%');

  const bar = page.getByTestId('loans-npl-bar').elements()[0] as HTMLElement;
  expect(bar.getAttribute('style')).toContain('50%');

  const activeBand = page.getByTestId('credit-band-very-good').elements()[0] as HTMLElement;
  expect(activeBand.getAttribute('data-active')).toBe('true');

  await expect.element(page.getByTestId('loans-auto-repay-info')).toHaveTextContent('50% and 100%');
  expect(page.getByTestId('loan-history-row').elements()).toHaveLength(2);
});

it('renders empty state when loan history is empty and FetchError on error', async () => {
  const { rerender } = await render(LoansPage, {
    data: {
      loans: {
        state: 'ok',
        data: {
          character_guid: GUID_DRIVER,
          character_name: 'TestDriver',
          credit_score: 100,
          credit_label: 'Neutral',
          loan_balance: 0,
          max_loan: 100_000,
          max_loan_reason: null,
          repayment_rate: 0,
          npl: null,
          history: [],
        },
      },
    } as never,
  });

  await expect.element(page.getByTestId('loans-history-empty')).toBeVisible();

  await rerender({
    data: {
      loans: { state: 'error', status: 500 },
    } as never,
  });
  await expect.element(page.getByTestId('fetch-error')).toHaveTextContent('HTTP 500');
});
