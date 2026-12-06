import { page } from '@vitest/browser/context';
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import RatesCard from './RatesCard.svelte';

it('renders auto-save and repayment sliders with presets and updates hidden inputs', async () => {
  await render(RatesCard, { savingRate: 0.25, repaymentRate: 0.5, form: null });

  const savingForm = page.getByTestId('saving-rate-form').elements()[0] as HTMLFormElement;
  const repaymentForm = page.getByTestId('repayment-rate-form').elements()[0] as HTMLFormElement;
  expect(savingForm.getAttribute('action')).toBe('?/setSavingRate');
  expect(repaymentForm.getAttribute('action')).toBe('?/setRepaymentRate');

  // Preset buttons exist on both sliders
  const preset75 = page.getByRole('button', { name: '75%' }).first();
  await preset75.click();

  const hiddenSaving = savingForm.querySelector('input[name="rate_percent"]') as HTMLInputElement;
  expect(hiddenSaving.value).toBe('75');
});

it('renders rate success and error feedback', async () => {
  const { rerender } = await render(RatesCard, {
    savingRate: 0.25,
    repaymentRate: 0.5,
    form: { rateAction: 'saving', rateSuccess: true, ratePercent: 40 },
  });
  await expect.element(page.getByTestId('saving-rate-status')).toHaveTextContent('40%');

  await rerender({
    savingRate: 0.25,
    repaymentRate: 0.5,
    form: { rateAction: 'repayment', rateError: 'invalid_rate' },
  });
  await expect.element(page.getByTestId('rate-error')).toHaveTextContent('0% and 100%');
});
