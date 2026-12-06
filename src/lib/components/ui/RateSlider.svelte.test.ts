import { page } from '@vitest/browser/context';
import { expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import RateSlider from './RateSlider.svelte';

it('synchronizes range, number input, and preset buttons', async () => {
  const onChange = vi.fn();
  await render(RateSlider, {
    label: 'Saving rate',
    value: 25,
    onChange,
  });

  const slider = page.getByRole('slider', { name: 'Saving rate' });
  const numberInput = page.getByRole('spinbutton', { name: 'Saving rate percentage' });

  await expect.element(slider).toHaveValue('25');
  await expect.element(numberInput).toHaveValue(25);

  await page.getByRole('button', { name: '75%' }).click();
  expect(onChange).toHaveBeenLastCalledWith(75);
  await expect.element(slider).toHaveValue('75');
  await expect.element(numberInput).toHaveValue(75);

  await numberInput.fill('40');
  expect(onChange).toHaveBeenLastCalledWith(40);
  await expect.element(slider).toHaveValue('40');
});

it('clamps out-of-range numeric input to bounds', async () => {
  const onChange = vi.fn();
  await render(RateSlider, {
    label: 'Repayment rate',
    value: 10,
    min: 0,
    max: 100,
    onChange,
  });

  const numberInput = page.getByRole('spinbutton', { name: 'Repayment rate percentage' });
  await numberInput.fill('150');
  expect(onChange).toHaveBeenLastCalledWith(100);
});
