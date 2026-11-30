import { page } from '@vitest/browser/context';
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import EmptyState from './EmptyState.svelte';

it('UI-EMPTY-01 renders the message under the caller test id', async () => {
  await render(EmptyState, { testid: 'ledger-empty', message: 'No ledger entries yet.' });

  await expect
    .element(page.getByTestId('ledger-empty'))
    .toHaveTextContent('No ledger entries yet.');
});

it('UI-EMPTY-02 does not announce itself like an error', async () => {
  await render(EmptyState, { testid: 'jobs-empty', message: 'No active jobs.' });

  const element = page.getByTestId('jobs-empty').elements()[0] as Element;
  expect(element.getAttribute('role')).toBeNull();
});
