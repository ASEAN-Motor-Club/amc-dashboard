import { page } from '@vitest/browser/context';
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import ThankDriverForm from './ThankDriverForm.svelte';

it('populates target input when clicking an online recipient chip and disables cooldown chips', async () => {
  await render(ThankDriverForm, {
    characterName: 'CallerDriver',
    onlineRecipients: [
      { name: 'HelperOne', cooldown_active: false, cooldown_remaining_seconds: 0 },
      { name: 'CoolDriver', cooldown_active: true, cooldown_remaining_seconds: 900 },
    ],
  });

  const coolChip = page.getByRole('button', { name: /CoolDriver/ });
  await expect.element(coolChip).toBeDisabled();

  const helperChip = page.getByRole('button', { name: 'HelperOne' });
  await expect.element(helperChip).toBeEnabled();
  await helperChip.click();

  const input = page.getByLabelText('Player name');
  await expect.element(input).toHaveValue('HelperOne');
  await expect.element(page.getByTestId('thank-submit')).toBeEnabled();
});

it('displays thank-you error and success feedback cleanly', async () => {
  await render(ThankDriverForm, {
    characterName: 'CallerDriver',
    form: { error: 'self_thank', target_name: 'CallerDriver' },
  });

  await expect.element(page.getByTestId('thank-error')).toHaveTextContent('own character');
});
