import { page } from '@vitest/browser/context';
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import NavLinks from './NavLinks.svelte';

it('COMP-01 renders href links and marks future sections disabled', async () => {
  render(NavLinks, {
    items: [
      { label: 'Dashboard', href: '/' },
      { label: 'Bank' },
      { label: 'Deliveries', href: '/deliveries' },
    ],
  });

  await expect.element(page.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('href', '/');
  await expect.element(page.getByRole('link', { name: 'Deliveries' })).toBeVisible();
  await expect.element(page.getByRole('link', { name: 'Bank' })).not.toBeInTheDocument();

  const disabled = page.getByText('Bank', { exact: false });
  expect(disabled.elements()).toHaveLength(1);
  await expect.element(disabled).toHaveAttribute('aria-disabled', 'true');
  await expect.element(disabled).toHaveTextContent('Bank');
  await expect.element(disabled).toHaveTextContent('soon');
});

it('COMP-02 marks only the current section with aria-current=page', async () => {
  await render(NavLinks, {
    items: [
      { label: 'Dashboard', href: '/' },
      { label: 'Bank', href: '/bank' },
      { label: 'Deliveries', href: '/deliveries' },
    ],
    current: '/bank',
  });

  await expect
    .element(page.getByRole('link', { name: 'Bank' }))
    .toHaveAttribute('aria-current', 'page');
  await expect
    .element(page.getByRole('link', { name: 'Dashboard' }))
    .not.toHaveAttribute('aria-current', 'page');
  await expect
    .element(page.getByRole('link', { name: 'Deliveries' }))
    .not.toHaveAttribute('aria-current', 'page');
});

it('COMP-02 keeps a section active on its child routes but not on siblings', async () => {
  await render(NavLinks, {
    items: [
      { label: 'Bank', href: '/bank' },
      { label: 'Deliveries', href: '/deliveries' },
    ],
    current: '/bank/statement',
  });

  await expect
    .element(page.getByRole('link', { name: 'Bank' }))
    .toHaveAttribute('aria-current', 'page');
  await expect
    .element(page.getByRole('link', { name: 'Deliveries' }))
    .not.toHaveAttribute('aria-current', 'page');
});
