import { page } from '@vitest/browser/context';
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import QuickActionsDeck from './QuickActionsDeck.svelte';

it('renders quick action links to key club routes', async () => {
  await render(QuickActionsDeck);

  await expect.element(page.getByTestId('cockpit-quick-actions')).toBeVisible();
  for (const label of [
    'Events',
    'AMC Radio',
    'Assistance',
    'Travel',
    'Bank',
    'Government',
    'Community',
    'Criminals',
    'Credits',
  ]) {
    await expect
      .element(page.getByRole('link', { name: new RegExp(`^${label}\\b`) }))
      .toBeVisible();
  }
});
