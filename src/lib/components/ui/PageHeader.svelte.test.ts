import { page } from '@vitest/browser/context';
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import PageHeader from './PageHeader.svelte';

it('UI-HDR-01 renders a single level-one heading and the description', async () => {
  await render(PageHeader, { title: 'Bank', description: 'Your own account.' });

  await expect.element(page.getByRole('heading', { level: 1, name: 'Bank' })).toBeVisible();
  await expect.element(page.getByText('Your own account.')).toBeVisible();
  expect(page.getByRole('heading', { level: 1 }).elements()).toHaveLength(1);
});

it('UI-HDR-02 omits the description paragraph when none is supplied', async () => {
  await render(PageHeader, { title: 'Jobs' });

  await expect.element(page.getByRole('heading', { level: 1, name: 'Jobs' })).toBeVisible();
  expect(page.getByText(/Signed in as|Your own account/).elements()).toHaveLength(0);
});
