import { page, userEvent } from '@vitest/browser/context';
import { expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Tabs from './Tabs.svelte';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'ledger', label: 'Ledger' },
  { id: 'disabled', label: 'Locked', disabled: true },
  { id: 'settings', label: 'Settings' },
];

it('renders tabs with active indicator and switches via click', async () => {
  const onChange = vi.fn();
  await render(Tabs, { tabs: TABS, activeTab: 'overview', onChange });

  const overviewTab = page.getByRole('tab', { name: 'Overview' });
  const ledgerTab = page.getByRole('tab', { name: 'Ledger' });

  await expect.element(overviewTab).toHaveAttribute('aria-selected', 'true');
  await expect.element(ledgerTab).toHaveAttribute('aria-selected', 'false');

  await ledgerTab.click();
  expect(onChange).toHaveBeenCalledWith('ledger');
  await expect.element(ledgerTab).toHaveAttribute('aria-selected', 'true');
});

it('supports keyboard arrow, Home, and End navigation skipping disabled tabs', async () => {
  const onChange = vi.fn();
  await render(Tabs, { tabs: TABS, activeTab: 'overview', onChange });

  const overviewTab = page.getByRole('tab', { name: 'Overview' });
  await overviewTab.click();

  await userEvent.keyboard('{ArrowRight}');
  expect(onChange).toHaveBeenLastCalledWith('ledger');

  // Skips disabled 'Locked' tab and lands on 'Settings'
  await userEvent.keyboard('{ArrowRight}');
  expect(onChange).toHaveBeenLastCalledWith('settings');

  // Wraps back to 'Overview'
  await userEvent.keyboard('{ArrowRight}');
  expect(onChange).toHaveBeenLastCalledWith('overview');

  await userEvent.keyboard('{End}');
  expect(onChange).toHaveBeenLastCalledWith('settings');

  await userEvent.keyboard('{Home}');
  expect(onChange).toHaveBeenLastCalledWith('overview');
});
