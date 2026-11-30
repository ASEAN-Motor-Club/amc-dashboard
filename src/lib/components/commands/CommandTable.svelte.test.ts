import { page } from '@vitest/browser/context';
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { COMMANDS_PAYLOAD } from '../../../test/fixtures/dashboard';
import { visibleCommands } from '../../commands';
import CommandTable from './CommandTable.svelte';

it('CMD-W-01 renders one row per visible command and web badges only for panel commands', async () => {
  const visible = visibleCommands(COMMANDS_PAYLOAD.commands, 'All', false);
  await render(CommandTable, { commands: visible });
  expect(page.getByTestId('command-row').elements()).toHaveLength(visible.length);
  expect(page.getByTestId('web-badge').elements()).toHaveLength(2);
  const rendered = page
    .getByTestId('command-row')
    .elements()
    .map((row) => row.textContent ?? '')
    .join(' ');
  // /tp is read-only but has no web panel, so it renders without a Web badge;
  // deprecated /oldpay is hidden unless the filter is enabled.
  expect(rendered).not.toContain('oldpay');
  expect(rendered).toContain('/tp');
  const rows = page.getByTestId('command-row').elements();
  expect(
    rows.some(
      (row) =>
        (row.textContent ?? '').includes('/tp') && !row.querySelector('[data-testid="web-badge"]'),
    ),
  ).toBe(true);
});

it('CH-CMD-01 web badges link to the production webPanel path exactly once', async () => {
  const visible = visibleCommands(COMMANDS_PAYLOAD.commands, 'All', false);
  await render(CommandTable, { commands: visible });
  const hrefs = page
    .getByTestId('web-badge')
    .elements()
    .map((badge) => badge.getAttribute('href'));
  // Production webPanel values already include /dashboard; the component must
  // not prefix a second copy (/dashboard/dashboard/bank).
  expect(hrefs).toEqual(['/bank', '/jobs']);
});

it('A11Y-TBL-02 the command catalogue has real column headers with scopes', async () => {
  await render(CommandTable, {
    commands: visibleCommands(COMMANDS_PAYLOAD.commands, 'All', false),
  });

  const table = page.getByRole('table', { name: 'Dashboard command catalogue' }).elements()[0];
  expect((table as Element).querySelector('caption')?.textContent?.trim()).toBe(
    'Dashboard command catalogue',
  );
  const headers = page.getByRole('columnheader').elements();
  expect(headers.map((header) => header.textContent?.trim())).toEqual([
    'Command',
    'Category',
    'Description',
    'Web panel',
  ]);
  expect(headers.every((header) => header.getAttribute('scope') === 'col')).toBe(true);
});
