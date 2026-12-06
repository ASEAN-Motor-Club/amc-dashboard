import { page } from '@vitest/browser/context';
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import WithdrawalForm from './WithdrawalForm.svelte';

const ATTEMPT_ID = '11111111-1111-4111-8111-111111111111';
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function hiddenAttemptId(): HTMLInputElement {
  return page.getByTestId('withdraw-attempt-id').elements()[0] as HTMLInputElement;
}

it('CH-F-01 / P0-5 posts to the named action and does not show code input before server issues one', async () => {
  await render(WithdrawalForm, { balance: 2_000_000, attemptId: ATTEMPT_ID, form: null });

  const form = page.getByTestId('withdraw-form').elements()[0] as Element;
  expect(form.getAttribute('action')).toBe('?/withdraw');
  expect(form.getAttribute('method')).toBe('post');
  expect(page.getByTestId('withdraw-confirmation').elements()).toHaveLength(0);

  // Typing a large amount must NOT show an empty confirmation-code box before
  // the server actually issues a code.
  await page.getByTestId('withdraw-amount').fill('1500000');
  expect(page.getByTestId('withdraw-confirmation').elements()).toHaveLength(0);
});

it('P0-5 amounts below 100,000 use a single-click confirm step with review summary', async () => {
  await render(WithdrawalForm, { balance: 125_000, attemptId: ATTEMPT_ID, form: null });

  await page.getByTestId('withdraw-amount').fill('5000');
  await page.getByTestId('withdraw-submit').click();

  await expect.element(page.getByTestId('withdraw-review')).toBeVisible();
  await expect.element(page.getByTestId('withdraw-review-amount')).toHaveTextContent('5,000');
  await expect
    .element(page.getByTestId('withdraw-review-balance-after'))
    .toHaveTextContent('120,000');
  expect(page.getByTestId('withdraw-confirm-amount').elements()).toHaveLength(0);
  await expect.element(page.getByTestId('withdraw-confirm')).toBeEnabled();

  // Cancelling returns to Step 1 and rotates attempt_id.
  const reviewAttemptId = hiddenAttemptId().value;
  await page.getByTestId('withdraw-cancel').click();
  expect(page.getByTestId('withdraw-review').elements()).toHaveLength(0);
  expect(hiddenAttemptId().value).toMatch(UUID_PATTERN);
  expect(hiddenAttemptId().value).not.toBe(reviewAttemptId);
});

it('P0-5 amounts >= 100,000 require re-typing the exact amount to enable confirm', async () => {
  await render(WithdrawalForm, { balance: 500_000, attemptId: ATTEMPT_ID, form: null });

  await page.getByTestId('withdraw-amount').fill('150000');
  await page.getByTestId('withdraw-submit').click();

  await expect.element(page.getByTestId('withdraw-review')).toBeVisible();
  await expect.element(page.getByTestId('withdraw-confirm-amount')).toBeVisible();
  await expect.element(page.getByTestId('withdraw-confirm')).toBeDisabled();

  await page.getByTestId('withdraw-confirm-amount').fill('15000');
  await expect.element(page.getByTestId('withdraw-confirm')).toBeDisabled();

  await page.getByTestId('withdraw-confirm-amount').fill('150000');
  await expect.element(page.getByTestId('withdraw-confirm')).toBeEnabled();
});

it('CH-F-02 / P0-5 renders distinct errors and shows initial confirmation code as status, not alert', async () => {
  const { rerender } = await render(WithdrawalForm, {
    balance: 125_000,
    attemptId: ATTEMPT_ID,
    form: { error: 'insufficient' },
  });
  await expect.element(page.getByTestId('withdraw-error')).toHaveTextContent('balance');

  await rerender({ balance: 125_000, attemptId: ATTEMPT_ID, form: { error: 'offline' } });
  await expect.element(page.getByTestId('withdraw-error')).toHaveTextContent('online');

  await rerender({
    balance: 2_000_000,
    attemptId: ATTEMPT_ID,
    form: { error: 'confirmation_required', confirmation_code: 'ABC123' },
  });
  await expect.element(page.getByTestId('withdraw-challenge')).toBeVisible();
  await expect.element(page.getByTestId('withdraw-confirmation-code')).toHaveTextContent('ABC123');
  await expect.element(page.getByTestId('withdraw-confirmation')).toBeVisible();
  expect(page.getByTestId('withdraw-error').elements()).toHaveLength(0);
});

it('CH-F-02 a successful withdrawal reports the new balance and journal id', async () => {
  await render(WithdrawalForm, {
    balance: 115_000,
    attemptId: ATTEMPT_ID,
    form: {
      success: true,
      withdrawal: { amount: 10_000, balance_after: 115_000, journal_id: 4242, status: 'ok' },
    },
  });

  await expect.element(page.getByTestId('withdraw-success')).toHaveTextContent('115,000');
  await expect.element(page.getByTestId('withdraw-success')).toHaveTextContent('4242');
});

it('P0-02 the amount field is numeric-only', async () => {
  await render(WithdrawalForm, { balance: 125_000, attemptId: ATTEMPT_ID, form: null });

  const input = page.getByTestId('withdraw-amount').elements()[0] as HTMLInputElement;
  expect(input.getAttribute('inputmode')).toBe('numeric');
  expect(input.getAttribute('pattern')).toBe('[0-9]+');
});

it('P0-02 the action-echoed confirmation code is bound back into the input', async () => {
  await render(WithdrawalForm, {
    balance: 2_000_000,
    attemptId: ATTEMPT_ID,
    form: {
      error: 'confirmation_required',
      amount: '1500000',
      confirmation_code: 'ABC123',
      entered_confirmation_code: 'WRONG1',
    },
  });

  // The backend-generated code is shown for reference; the player's own
  // input is restored into the field after a rejected code.
  await expect.element(page.getByTestId('withdraw-confirmation-code')).toHaveTextContent('ABC123');
  await expect.element(page.getByTestId('withdraw-confirmation')).toHaveValue('WRONG1');
  await expect.element(page.getByTestId('withdraw-error')).toHaveTextContent('confirmation code');
  expect(hiddenAttemptId().value).toBe(ATTEMPT_ID);
});

it('P0-01 renders the load attempt id as a hidden field and rotates it when the amount changes', async () => {
  await render(WithdrawalForm, { balance: 125_000, attemptId: ATTEMPT_ID, form: null });

  expect(hiddenAttemptId().value).toBe(ATTEMPT_ID);

  await page.getByTestId('withdraw-amount').fill('25');
  const firstRotation = hiddenAttemptId().value;
  expect(firstRotation).toMatch(UUID_PATTERN);
  expect(firstRotation).not.toBe(ATTEMPT_ID);

  await page.getByTestId('withdraw-amount').fill('26');
  expect(hiddenAttemptId().value).toMatch(UUID_PATTERN);
  expect(hiddenAttemptId().value).not.toBe(firstRotation);
});

it('P0-01 a confirmation retry keeps the echoed attempt id', async () => {
  await render(WithdrawalForm, {
    balance: 2_000_000,
    attemptId: '22222222-2222-4222-8222-222222222222',
    form: {
      error: 'confirmation_required',
      amount: '1500000',
      confirmation_code: 'ABC123',
      attempt_id: ATTEMPT_ID,
    },
  });

  expect(hiddenAttemptId().value).toBe(ATTEMPT_ID);

  // Entering the code is not an amount change, so the id must not rotate.
  await page.getByTestId('withdraw-confirmation').fill('ABC123');
  expect(hiddenAttemptId().value).toBe(ATTEMPT_ID);
});

it('shows presence badge, daily cap note and wires aria-invalid / aria-describedby', async () => {
  const { rerender } = await render(WithdrawalForm, {
    balance: 125_000,
    attemptId: ATTEMPT_ID,
    presence: {
      online: true,
      character_guid_present: true,
      vehicle_present: true,
      on_duty: false,
      afk: false,
      checked_at: '2026-12-06T00:00:00Z',
    },
    form: null,
  });

  await expect.element(page.getByTestId('withdraw-presence')).toHaveTextContent('In-game: Online');
  await expect.element(page.getByTestId('withdraw-cap-note')).toHaveTextContent('$5,000,000');

  const input = page.getByTestId('withdraw-amount').elements()[0] as HTMLInputElement;
  expect(input.getAttribute('aria-describedby')).toContain('withdraw-cap-note');
  expect(input.getAttribute('aria-invalid')).toBeNull();

  await page.getByTestId('withdraw-submit').click();
  expect(input.getAttribute('aria-invalid')).toBe('true');
  expect(input.getAttribute('aria-describedby')).toContain('withdraw-error');

  await rerender({
    balance: 125_000,
    attemptId: ATTEMPT_ID,
    presence: {
      online: false,
      character_guid_present: false,
      vehicle_present: false,
      on_duty: false,
      afk: false,
      checked_at: '2026-12-06T00:00:00Z',
    },
    form: null,
  });
  await expect.element(page.getByTestId('withdraw-presence')).toHaveTextContent('In-game: Offline');
});
