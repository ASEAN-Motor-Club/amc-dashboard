import { page, userEvent } from '@vitest/browser/context';
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { PlayerAccountResponse } from '$lib/api/types/settings';
import AccountSettings from './AccountSettings.svelte';

const ACCOUNT: PlayerAccountResponse = {
  player_id: 765611980000001,
  language: 'en-gb',
  language_label: 'English',
  available_languages: [
    { code: 'en-gb', label: 'English' },
    { code: 'id', label: 'Bahasa Indonesia' },
    { code: 'zh-hans', label: '简体中文' },
  ],
  discord_user_id: '123456789012345678',
  discord_name: 'AceDriver',
  verified: true,
  member: true,
  social_score: 42,
  login_streak: 9,
  job_streak: 4,
  longest_job_streak: 7,
  forced_name: null,
  characters: [
    {
      id: 1,
      guid: 'GUID001',
      name: 'Alpha',
      custom_name: null,
      last_online: '2026-12-01T10:00:00Z',
      driver_level: 10,
      is_gov_employee: true,
      rp_mode: false,
      reject_ubi: false,
      saving_rate: 0.5,
      loan_repayment_rate: 0.2,
    },
  ],
  capabilities: {
    admin: false,
    police_on_duty: false,
    gov_employee: true,
    event_staff: false,
  },
};

it('renders language selector, Discord identity, and quick links', async () => {
  await render(AccountSettings, { account: ACCOUNT });

  expect(page.getByTestId('current-language-badge').element().textContent).toContain('English');
  expect(page.getByTestId('account-discord-name').element().textContent).toContain('AceDriver');
  expect(page.getByTestId('link-gov-ubi').element().getAttribute('href')).toBe('/gov?tab=ubi');
  expect(page.getByTestId('link-bank-rates').element().getAttribute('href')).toBe('/bank');

  // Save disabled until language selection changes
  expect(page.getByTestId('language-save-button').element()).toBeDisabled();
  await userEvent.click(page.getByTestId('language-option-id'));
  expect(page.getByTestId('language-save-button').element()).toBeEnabled();
  expect(page.getByTestId('link-discord-button').query()).toBeNull();
});

it('shows one-click Link Discord button when unverified and linked banner', async () => {
  await render(AccountSettings, {
    account: {
      ...ACCOUNT,
      discord_user_id: null,
      discord_name: null,
      verified: false,
    },
    discordStatus: 'linked',
  });

  const btn = page.getByTestId('link-discord-button').element();
  expect(btn.getAttribute('href')).toBe('/auth/discord/link');
  expect(page.getByTestId('discord-link-status').element().textContent).toContain(
    'Discord account linked successfully.',
  );
});

it('renders conflict banner when discord link fails with already_linked', async () => {
  await render(AccountSettings, {
    account: {
      ...ACCOUNT,
      discord_user_id: null,
      discord_name: null,
      verified: false,
    },
    discordStatus: 'already_linked',
  });
  expect(page.getByTestId('discord-link-status').element().textContent).toContain(
    'already linked to another AMC player',
  );
});

it('renders Appearance & Theme selector and updates document theme', async () => {
  await render(AccountSettings, { account: ACCOUNT, theme: 'ledger' });

  const vistaBtn = page.getByTestId('settings-theme-vista');
  await userEvent.click(vistaBtn);
  expect(document.documentElement.dataset.theme).toBe('vista');
});
