import { page } from '@vitest/browser/context';
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import NavLinks from './NavLinks.svelte';

it('COMP-01 renders href links and marks future sections disabled', async () => {
  render(NavLinks, {
    items: [
      { label: 'Dashboard', href: '/dashboard' },
      { label: 'Bank' },
      { label: 'Deliveries', href: '/dashboard/deliveries' },
    ],
  });

  await expect
    .element(page.getByRole('link', { name: 'Dashboard' }))
    .toHaveAttribute('href', '/dashboard');
  await expect.element(page.getByRole('link', { name: 'Deliveries' })).toBeVisible();
  await expect.element(page.getByRole('link', { name: 'Bank' })).not.toBeInTheDocument();

  const disabled = page.getByText('Bank', { exact: false });
  expect(disabled.elements()).toHaveLength(1);
  await expect.element(disabled).toHaveAttribute('aria-disabled', 'true');
  await expect.element(disabled).toHaveTextContent('Bank');
  await expect.element(disabled).toHaveTextContent('soon');
});
